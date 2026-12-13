"use client";

import { Suspense, useEffect, useRef, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import {
  User,
  Mail,
  Phone,
  Briefcase,
  Award,
  Calendar,
  Camera,
  Trash2,
  Pencil,
  KeyRound,
  CheckCircle2,
  AlertCircle,
  Eye,
  EyeOff,
  Loader2,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { useAuth } from "@/hooks/useAuth";
import axiosInstance from "@/lib/axios";

type ProfileTab = "view" | "edit" | "password";

const EXPERIENCE_LEVELS = ["Fresher", "Junior", "Mid", "Senior"] as const;

async function resizeImageToDataUrl(file: File, maxSize = 320): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onerror = () => reject(new Error("Failed to read image file"));
    reader.onload = () => {
      const img = new Image();
      img.onerror = () => reject(new Error("Invalid image file"));
      img.onload = () => {
        const scale = Math.min(1, maxSize / Math.max(img.width, img.height));
        const width = Math.max(1, Math.round(img.width * scale));
        const height = Math.max(1, Math.round(img.height * scale));
        const canvas = document.createElement("canvas");
        canvas.width = width;
        canvas.height = height;
        const ctx = canvas.getContext("2d");
        if (!ctx) {
          resolve(String(reader.result));
          return;
        }
        ctx.drawImage(img, 0, 0, width, height);
        resolve(canvas.toDataURL("image/jpeg", 0.85));
      };
      img.src = String(reader.result);
    };
    reader.readAsDataURL(file);
  });
}

function ProfileContent() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const { user, isLoggedIn, isLoading: authLoading, refreshUser, updateUser } =
    useAuth();

  const tabParam = searchParams.get("tab");
  const initialTab: ProfileTab =
    tabParam === "edit"
      ? "edit"
      : tabParam === "password"
        ? "password"
        : "view";

  const [activeTab, setActiveTab] = useState<ProfileTab>(initialTab);
  const refreshedRef = useRef(false);
  const avatarInputRef = useRef<HTMLInputElement>(null);

  // Edit profile form state
  const [name, setName] = useState("");
  const [phone, setPhone] = useState("");
  const [avatar, setAvatar] = useState("");
  const [targetJobRole, setTargetJobRole] = useState("");
  const [experienceLevel, setExperienceLevel] = useState("");
  const [savingProfile, setSavingProfile] = useState(false);
  const [uploadingAvatar, setUploadingAvatar] = useState(false);
  const [profileError, setProfileError] = useState<string | null>(null);
  const [profileSuccess, setProfileSuccess] = useState<string | null>(null);

  // Change password form state
  const [currentPassword, setCurrentPassword] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [showCurrentPw, setShowCurrentPw] = useState(false);
  const [showNewPw, setShowNewPw] = useState(false);
  const [showConfirmPw, setShowConfirmPw] = useState(false);
  const [savingPassword, setSavingPassword] = useState(false);
  const [passwordError, setPasswordError] = useState<string | null>(null);
  const [passwordSuccess, setPasswordSuccess] = useState<string | null>(null);

  useEffect(() => {
    setActiveTab(
      tabParam === "edit"
        ? "edit"
        : tabParam === "password"
          ? "password"
          : "view",
    );
  }, [tabParam]);

  useEffect(() => {
    if (!authLoading && !isLoggedIn) {
      router.push("/login");
    }
  }, [authLoading, isLoggedIn, router]);

  useEffect(() => {
    if (!isLoggedIn || refreshedRef.current) return;
    refreshedRef.current = true;
    refreshUser();
  }, [isLoggedIn, refreshUser]);

  useEffect(() => {
    if (!user) return;
    setName(user.name || "");
    setPhone(user.phone || "");
    setAvatar(user.avatar || "");
    setTargetJobRole(user.targetJobRole || "");
    setExperienceLevel(user.experienceLevel || "");
  }, [user]);

  const switchTab = (tab: ProfileTab) => {
    setActiveTab(tab);
    setProfileError(null);
    setProfileSuccess(null);
    setPasswordError(null);
    setPasswordSuccess(null);
    const url = tab === "view" ? "/profile" : `/profile?tab=${tab}`;
    router.replace(url, { scroll: false });
  };

  const handleAvatarFileSelected = async (
    e: React.ChangeEvent<HTMLInputElement>,
  ) => {
    const file = e.target.files?.[0];
    e.target.value = "";
    if (!file) return;

    const allowed = [
      "image/png",
      "image/jpeg",
      "image/jpg",
      "image/webp",
      "image/gif",
    ];
    if (!allowed.includes(file.type)) {
      setProfileError("Please select a PNG, JPG, WEBP, or GIF image.");
      return;
    }
    if (file.size > 5 * 1024 * 1024) {
      setProfileError("Image file must be under 5MB.");
      return;
    }

    try {
      setUploadingAvatar(true);
      setProfileError(null);
      setProfileSuccess(null);
      const dataUrl = await resizeImageToDataUrl(file, 320);
      setAvatar(dataUrl);

      // If user triggers avatar change from View Profile, persist immediately
      if (activeTab === "view") {
        const { data } = await axiosInstance.put("/api/auth/profile", {
          name: user?.name || name,
          phone: user?.phone || "",
          avatar: dataUrl,
          targetJobRole: user?.targetJobRole || "",
          experienceLevel: user?.experienceLevel || "",
        });
        updateUser(data.user);
        setProfileSuccess("Profile picture updated successfully!");
      }
    } catch (err: unknown) {
      const msg =
        (err as { response?: { data?: { message?: string } } })?.response?.data
          ?.message || "Failed to update profile picture.";
      setProfileError(msg);
    } finally {
      setUploadingAvatar(false);
    }
  };

  const handleRemoveAvatar = async () => {
    setAvatar("");
    if (activeTab === "view") {
      try {
        setUploadingAvatar(true);
        setProfileError(null);
        const { data } = await axiosInstance.put("/api/auth/profile", {
          name: user?.name || name,
          phone: user?.phone || "",
          avatar: "",
          targetJobRole: user?.targetJobRole || "",
          experienceLevel: user?.experienceLevel || "",
        });
        updateUser(data.user);
        setProfileSuccess("Profile picture removed.");
      } catch (err: unknown) {
        const msg =
          (err as { response?: { data?: { message?: string } } })?.response
            ?.data?.message || "Failed to remove profile picture.";
        setProfileError(msg);
      } finally {
        setUploadingAvatar(false);
      }
    }
  };

  const handleSaveProfile = async (e: React.FormEvent) => {
    e.preventDefault();
    setProfileError(null);
    setProfileSuccess(null);

    const trimmedName = name.trim();
    if (trimmedName.length < 2 || trimmedName.length > 80) {
      setProfileError("Full name must be between 2 and 80 characters.");
      return;
    }

    const trimmedPhone = phone.trim();
    if (trimmedPhone && !/^[+\d\s().-]{7,20}$/.test(trimmedPhone)) {
      setProfileError("Please enter a valid phone number (7–20 digits).");
      return;
    }

    if (
      experienceLevel &&
      !EXPERIENCE_LEVELS.includes(
        experienceLevel as (typeof EXPERIENCE_LEVELS)[number],
      )
    ) {
      setProfileError("Please select a valid experience level.");
      return;
    }

    try {
      setSavingProfile(true);
      const { data } = await axiosInstance.put("/api/auth/profile", {
        name: trimmedName,
        phone: trimmedPhone,
        avatar,
        targetJobRole: targetJobRole.trim(),
        experienceLevel,
      });

      updateUser(data.user);
      setProfileSuccess("Profile updated successfully!");
      setActiveTab("view");
      router.replace("/profile", { scroll: false });
    } catch (err: unknown) {
      const msg =
        (err as { response?: { data?: { message?: string } } })?.response?.data
          ?.message || "Failed to save profile changes. Please try again.";
      setProfileError(msg);
    } finally {
      setSavingProfile(false);
    }
  };

  const handleCancelEdit = () => {
    if (user) {
      setName(user.name || "");
      setPhone(user.phone || "");
      setAvatar(user.avatar || "");
      setTargetJobRole(user.targetJobRole || "");
      setExperienceLevel(user.experienceLevel || "");
    }
    switchTab("view");
  };

  const handleChangePassword = async (e: React.FormEvent) => {
    e.preventDefault();
    setPasswordError(null);
    setPasswordSuccess(null);

    if (!currentPassword || !newPassword || !confirmPassword) {
      setPasswordError("All password fields are required.");
      return;
    }
    if (newPassword.length < 6) {
      setPasswordError("New password must be at least 6 characters long.");
      return;
    }
    if (newPassword !== confirmPassword) {
      setPasswordError("New password and confirm password do not match.");
      return;
    }
    if (newPassword === currentPassword) {
      setPasswordError(
        "New password must be different from your current password.",
      );
      return;
    }

    try {
      setSavingPassword(true);
      const { data } = await axiosInstance.put("/api/auth/change-password", {
        currentPassword,
        newPassword,
        confirmPassword,
      });
      setPasswordSuccess(data.message || "Password changed successfully!");
      setCurrentPassword("");
      setNewPassword("");
      setConfirmPassword("");
    } catch (err: unknown) {
      const msg =
        (err as { response?: { data?: { message?: string } } })?.response?.data
          ?.message || "Failed to change password. Please try again.";
      setPasswordError(msg);
    } finally {
      setSavingPassword(false);
    }
  };

  if (authLoading) {
    return (
      <div className="min-h-screen bg-background flex items-center justify-center">
        <div className="flex flex-col items-center gap-3">
          <div className="w-10 h-10 rounded-full border-4 border-primary border-t-transparent animate-spin" />
          <p className="text-sm text-muted-foreground">Loading profile…</p>
        </div>
      </div>
    );
  }

  if (!isLoggedIn || !user) return null;

  const initial = user.name?.trim().charAt(0).toUpperCase() || "U";
  const displayAvatar = activeTab === "edit" ? avatar : user.avatar || "";
  const createdDate = user.createdAt
    ? new Date(user.createdAt).toLocaleDateString("en-IN", {
        day: "numeric",
        month: "short",
        year: "numeric",
      })
    : "—";

  return (
    <div className="min-h-screen bg-background">
      <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 py-8 md:py-12 space-y-6">
        {/* Page Header */}
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
          <div>
            <p className="text-xs font-semibold uppercase tracking-wider text-primary mb-1">
              Account Settings
            </p>
            <h1 className="text-3xl font-black text-foreground">My Profile</h1>
            <p className="text-sm text-muted-foreground mt-1">
              Manage your personal details, interview preferences, and password
            </p>
          </div>
          <Button
            variant="outline"
            onClick={() => router.push("/dashboard")}
            className="rounded-full px-5 self-start sm:self-auto"
          >
            Back to Dashboard
          </Button>
        </div>

        {/* Profile Summary Banner */}
        <Card className="p-6 border border-border/60 shadow-sm">
          <div className="flex flex-col sm:flex-row items-center sm:items-start gap-5">
            <div className="relative group">
              {displayAvatar ? (
                <img
                  src={displayAvatar}
                  alt={user.name || "Profile picture"}
                  className="w-24 h-24 rounded-full object-cover border-2 border-primary/30 shadow-md"
                />
              ) : (
                <div className="w-24 h-24 rounded-full bg-gradient-to-br from-primary to-accent flex items-center justify-center shadow-md">
                  <span className="text-white font-black text-3xl">
                    {initial}
                  </span>
                </div>
              )}

              <button
                type="button"
                onClick={() => avatarInputRef.current?.click()}
                disabled={uploadingAvatar}
                title="Change profile picture"
                className="absolute bottom-0 right-0 w-8 h-8 rounded-full bg-primary text-primary-foreground shadow-md flex items-center justify-center hover:opacity-90 transition-opacity border-2 border-background"
              >
                {uploadingAvatar ? (
                  <Loader2 className="w-3.5 h-3.5 animate-spin" />
                ) : (
                  <Camera className="w-3.5 h-3.5" />
                )}
              </button>

              <input
                ref={avatarInputRef}
                type="file"
                accept="image/png,image/jpeg,image/webp,image/gif"
                className="hidden"
                onChange={handleAvatarFileSelected}
              />
            </div>

            <div className="flex-1 text-center sm:text-left min-w-0 space-y-2">
              <div>
                <h2 className="text-xl font-black text-foreground truncate">
                  {user.name || "User"}
                </h2>
                <p className="text-sm text-muted-foreground truncate">
                  {user.email}
                </p>
              </div>

              <div className="flex flex-wrap items-center justify-center sm:justify-start gap-2">
                {user.targetJobRole && (
                  <span className="text-xs font-semibold px-3 py-1 rounded-full bg-primary/10 text-primary border border-primary/20">
                    {user.targetJobRole}
                  </span>
                )}
                {user.experienceLevel && (
                  <span className="text-xs font-semibold px-3 py-1 rounded-full bg-muted text-foreground border border-border/60">
                    {user.experienceLevel}
                  </span>
                )}
                <span className="text-xs text-muted-foreground">
                  Member since {createdDate}
                </span>
              </div>

              <div className="flex flex-wrap items-center justify-center sm:justify-start gap-2 pt-1">
                <Button
                  type="button"
                  size="sm"
                  variant="outline"
                  disabled={uploadingAvatar}
                  onClick={() => avatarInputRef.current?.click()}
                  className="rounded-full text-xs gap-1.5"
                >
                  <Camera className="w-3.5 h-3.5" />
                  Change Picture
                </Button>
                {displayAvatar && (
                  <Button
                    type="button"
                    size="sm"
                    variant="ghost"
                    disabled={uploadingAvatar}
                    onClick={handleRemoveAvatar}
                    className="rounded-full text-xs text-destructive hover:text-destructive hover:bg-destructive/10 gap-1"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                    Remove
                  </Button>
                )}
              </div>
            </div>
          </div>
        </Card>

        {/* Navigation Tabs */}
        <div className="flex items-center gap-1 border-b border-border/50 overflow-x-auto">
          {(
            [
              { id: "view", label: "View Profile", icon: User },
              { id: "edit", label: "Edit Profile", icon: Pencil },
              { id: "password", label: "Change Password", icon: KeyRound },
            ] as const
          ).map((tab) => {
            const Icon = tab.icon;
            const active = activeTab === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                onClick={() => switchTab(tab.id)}
                className={`flex items-center gap-2 px-4 py-2.5 text-sm font-semibold border-b-2 -mb-px whitespace-nowrap transition-all ${
                  active
                    ? "border-primary text-primary"
                    : "border-transparent text-muted-foreground hover:text-foreground"
                }`}
              >
                <Icon className="w-4 h-4" />
                {tab.label}
              </button>
            );
          })}
        </div>

        {/* Feedback Banners */}
        {profileSuccess && (
          <div className="flex items-center gap-2 rounded-xl border border-green-500/30 bg-green-500/10 px-4 py-3 text-sm text-green-700 dark:text-green-400">
            <CheckCircle2 className="w-4 h-4 flex-shrink-0" />
            <span>{profileSuccess}</span>
          </div>
        )}
        {profileError && (
          <div className="flex items-center gap-2 rounded-xl border border-destructive/30 bg-destructive/10 px-4 py-3 text-sm text-destructive">
            <AlertCircle className="w-4 h-4 flex-shrink-0" />
            <span>{profileError}</span>
          </div>
        )}

        {/* ── Tab 1: View Profile ── */}
        {activeTab === "view" && (
          <Card className="p-6 border border-border/60 shadow-sm space-y-6">
            <div className="flex items-center justify-between gap-2">
              <h3 className="text-base font-bold text-foreground">
                Personal & Career Information
              </h3>
              <Button
                size="sm"
                onClick={() => switchTab("edit")}
                className="rounded-full bg-gradient-to-r from-primary to-accent hover:opacity-90 text-white gap-1.5"
              >
                <Pencil className="w-3.5 h-3.5" />
                Edit Profile
              </Button>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              {[
                {
                  label: "Full Name",
                  value: user.name || "—",
                  icon: User,
                },
                {
                  label: "Email Address",
                  value: user.email || "—",
                  icon: Mail,
                },
                {
                  label: "Phone Number",
                  value: user.phone || "Not provided",
                  icon: Phone,
                },
                {
                  label: "Target Job Role",
                  value: user.targetJobRole || "Not set",
                  icon: Briefcase,
                },
                {
                  label: "Experience Level",
                  value: user.experienceLevel || "Not set",
                  icon: Award,
                },
                {
                  label: "Account Creation Date",
                  value: createdDate,
                  icon: Calendar,
                },
              ].map((field) => {
                const Icon = field.icon;
                return (
                  <div
                    key={field.label}
                    className="p-4 rounded-xl bg-muted/30 border border-border/50 flex items-start gap-3"
                  >
                    <div className="w-9 h-9 rounded-lg bg-primary/10 text-primary flex items-center justify-center flex-shrink-0">
                      <Icon className="w-4 h-4" />
                    </div>
                    <div className="min-w-0">
                      <p className="text-xs text-muted-foreground font-medium">
                        {field.label}
                      </p>
                      <p className="text-sm font-semibold text-foreground mt-0.5 break-words">
                        {field.value}
                      </p>
                    </div>
                  </div>
                );
              })}
            </div>
          </Card>
        )}

        {/* ── Tab 2: Edit Profile ── */}
        {activeTab === "edit" && (
          <Card className="p-6 border border-border/60 shadow-sm">
            <form onSubmit={handleSaveProfile} className="space-y-5">
              <div>
                <h3 className="text-base font-bold text-foreground">
                  Edit Profile
                </h3>
                <p className="text-xs text-muted-foreground mt-0.5">
                  Update your details and interview preparation profile
                </p>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div className="space-y-1.5">
                  <label className="text-xs font-semibold text-foreground">
                    Full Name *
                  </label>
                  <Input
                    type="text"
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    placeholder="Enter your full name"
                    required
                  />
                </div>

                <div className="space-y-1.5">
                  <label className="text-xs font-semibold text-foreground">
                    Email Address
                  </label>
                  <Input
                    type="email"
                    value={user.email || ""}
                    disabled
                    className="opacity-70 cursor-not-allowed"
                  />
                </div>

                <div className="space-y-1.5">
                  <label className="text-xs font-semibold text-foreground">
                    Phone Number
                  </label>
                  <Input
                    type="tel"
                    value={phone}
                    onChange={(e) => setPhone(e.target.value)}
                    placeholder="e.g. +91 98765 43210"
                  />
                </div>

                <div className="space-y-1.5">
                  <label className="text-xs font-semibold text-foreground">
                    Target Job Role
                  </label>
                  <Input
                    type="text"
                    value={targetJobRole}
                    onChange={(e) => setTargetJobRole(e.target.value)}
                    placeholder="e.g. Frontend Developer"
                  />
                </div>

                <div className="space-y-1.5 sm:col-span-2">
                  <label className="text-xs font-semibold text-foreground">
                    Experience Level
                  </label>
                  <div className="flex flex-wrap gap-2">
                    {EXPERIENCE_LEVELS.map((lvl) => (
                      <button
                        key={lvl}
                        type="button"
                        onClick={() => setExperienceLevel(lvl)}
                        className={`px-4 py-1.5 rounded-full text-xs font-semibold border transition-all ${
                          experienceLevel === lvl
                            ? "bg-primary text-primary-foreground border-primary"
                            : "border-border text-muted-foreground hover:border-primary/50 hover:text-foreground"
                        }`}
                      >
                        {lvl}
                      </button>
                    ))}
                  </div>
                </div>
              </div>

              <div className="flex flex-wrap items-center justify-end gap-2 pt-3 border-t border-border/50">
                <Button
                  type="button"
                  variant="outline"
                  onClick={handleCancelEdit}
                  disabled={savingProfile}
                  className="rounded-full px-5"
                >
                  Cancel
                </Button>
                <Button
                  type="submit"
                  disabled={savingProfile}
                  className="rounded-full px-6 bg-gradient-to-r from-primary to-accent hover:opacity-90 text-white font-semibold"
                >
                  {savingProfile ? "Saving..." : "Save Changes"}
                </Button>
              </div>
            </form>
          </Card>
        )}

        {/* ── Tab 3: Change Password ── */}
        {activeTab === "password" && (
          <Card className="p-6 border border-border/60 shadow-sm">
            <form onSubmit={handleChangePassword} className="space-y-5 max-w-lg">
              <div>
                <h3 className="text-base font-bold text-foreground">
                  Change Password
                </h3>
                <p className="text-xs text-muted-foreground mt-0.5">
                  Choose a strong password of at least 6 characters
                </p>
              </div>

              {passwordSuccess && (
                <div className="flex items-center gap-2 rounded-xl border border-green-500/30 bg-green-500/10 px-4 py-3 text-sm text-green-700 dark:text-green-400">
                  <CheckCircle2 className="w-4 h-4 flex-shrink-0" />
                  <span>{passwordSuccess}</span>
                </div>
              )}

              {passwordError && (
                <div className="flex items-center gap-2 rounded-xl border border-destructive/30 bg-destructive/10 px-4 py-3 text-sm text-destructive">
                  <AlertCircle className="w-4 h-4 flex-shrink-0" />
                  <span>{passwordError}</span>
                </div>
              )}

              <div className="space-y-4">
                <div className="space-y-1.5">
                  <label className="text-xs font-semibold text-foreground">
                    Current Password *
                  </label>
                  <div className="relative">
                    <Input
                      type={showCurrentPw ? "text" : "password"}
                      value={currentPassword}
                      onChange={(e) => setCurrentPassword(e.target.value)}
                      placeholder="Enter current password"
                      required
                      className="pr-10"
                    />
                    <button
                      type="button"
                      onClick={() => setShowCurrentPw((v) => !v)}
                      className="absolute right-3 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground"
                      aria-label="Toggle current password visibility"
                    >
                      {showCurrentPw ? (
                        <EyeOff className="w-4 h-4" />
                      ) : (
                        <Eye className="w-4 h-4" />
                      )}
                    </button>
                  </div>
                </div>

                <div className="space-y-1.5">
                  <label className="text-xs font-semibold text-foreground">
                    New Password *
                  </label>
                  <div className="relative">
                    <Input
                      type={showNewPw ? "text" : "password"}
                      value={newPassword}
                      onChange={(e) => setNewPassword(e.target.value)}
                      placeholder="At least 6 characters"
                      required
                      className="pr-10"
                    />
                    <button
                      type="button"
                      onClick={() => setShowNewPw((v) => !v)}
                      className="absolute right-3 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground"
                      aria-label="Toggle new password visibility"
                    >
                      {showNewPw ? (
                        <EyeOff className="w-4 h-4" />
                      ) : (
                        <Eye className="w-4 h-4" />
                      )}
                    </button>
                  </div>
                </div>

                <div className="space-y-1.5">
                  <label className="text-xs font-semibold text-foreground">
                    Confirm New Password *
                  </label>
                  <div className="relative">
                    <Input
                      type={showConfirmPw ? "text" : "password"}
                      value={confirmPassword}
                      onChange={(e) => setConfirmPassword(e.target.value)}
                      placeholder="Re-enter new password"
                      required
                      className="pr-10"
                    />
                    <button
                      type="button"
                      onClick={() => setShowConfirmPw((v) => !v)}
                      className="absolute right-3 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground"
                      aria-label="Toggle confirm password visibility"
                    >
                      {showConfirmPw ? (
                        <EyeOff className="w-4 h-4" />
                      ) : (
                        <Eye className="w-4 h-4" />
                      )}
                    </button>
                  </div>
                </div>
              </div>

              <div className="pt-2">
                <Button
                  type="submit"
                  disabled={savingPassword}
                  className="rounded-full px-6 bg-gradient-to-r from-primary to-accent hover:opacity-90 text-white font-semibold"
                >
                  {savingPassword ? "Updating..." : "Update Password"}
                </Button>
              </div>
            </form>
          </Card>
        )}
      </div>
    </div>
  );
}

export default function ProfilePage() {
  return (
    <Suspense
      fallback={
        <div className="min-h-screen bg-background flex items-center justify-center">
          <div className="w-10 h-10 rounded-full border-4 border-primary border-t-transparent animate-spin" />
        </div>
      }
    >
      <ProfileContent />
    </Suspense>
  );
}
