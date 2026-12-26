"use client";

import { CategoryMark, NameMark, Loader } from "../components/Mark";
import { useEffect, useState, useCallback } from "react";
import { User, Flag, Users, Trophy, MapPin, Edit3, Save, X, Calendar, Target } from "lucide-react";

interface Profile {
  id: number;
  username: string;
  bio: string;
  country: string;
  avatarUrl: string;
  createdAt: string;
  totalPoints: number;
  challengesSolved: {
    id: number;
    name: string;
    category: string;
    points: number;
  }[];
  team?: { id: number; name: string } | null;
}

interface ProfileForm {
  bio: string;
  country: string;
  avatarUrl: string;
}

// API helper function
async function apiFetch(endpoint: string, options?: any) {
  const baseUrl = process.env.NEXT_PUBLIC_API_URL;
  const res = await fetch(`${baseUrl}${endpoint}`, {
    credentials: "include",
    headers: {
      "Content-Type": "application/json",
    },
    ...options,
  });
  return res.json();
}

export default function ProfilePage() {
  const [profile, setProfile] = useState<Profile | null>(null);
  const [form, setForm] = useState<ProfileForm>({
    bio: "",
    country: "",
    avatarUrl: "",
  });

  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [editing, setEditing] = useState(false);

  /** Fetch Profile — Optimized */
  const fetchProfile = useCallback(async () => {
    try {
      setLoading(true);
      const data = await apiFetch("/profile/me");

      setProfile(data);
      setForm({
        bio: data.bio || "",
        country: data.country || "",
        avatarUrl: data.avatarUrl || "",
      });
    } catch (err) {
      console.error("Profile fetch error:", err);
    } finally {
      setLoading(false);
    }
  }, []);

  /** Save Profile */
  const saveProfile = useCallback(async () => {
    try {
      setSaving(true);
      const res = await apiFetch("/profile/me", {
        method: "PUT",
        body: JSON.stringify(form),
      });

      if (res.user) {
        setProfile(res.user);
        setEditing(false);
      }
    } catch (err) {
      console.error("Profile update error:", err);
    } finally {
      setSaving(false);
    }
  }, [form]);

  useEffect(() => {
    fetchProfile();
  }, [fetchProfile]);

  /* ----------------------------------------------------------------------
   * LOADING
   * ---------------------------------------------------------------------- */
  if (loading) {
    return (
      <div className="flex items-center justify-center min-h-screen">
        <Loader label="Loading profile" />
      </div>
    );
  }

  if (!profile) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="panel text-center p-10">
          <User className="w-16 h-16 text-faint mx-auto mb-4" strokeWidth={1.25} />
          <p className="text-ink text-lg">No profile found. Please log in.</p>
        </div>
      </div>
    );
  }

  const hasAvatar = !!form.avatarUrl && form.avatarUrl !== "/default-avatar.png";

  /* ----------------------------------------------------------------------
   * MAIN UI
   * ---------------------------------------------------------------------- */
  return (
    <div className="min-h-screen text-ink">
      <div className="p-6 max-w-5xl mx-auto">
        {/* Profile Card */}
        <div className="panel overflow-hidden">
          {/* Header Banner */}
          <div className="relative h-32 lit-head border-b border-line">
            {/* Edit Button */}
            <div className="absolute top-6 right-6">
              {!editing ? (
                <button onClick={() => setEditing(true)} className="btn btn-quiet px-4 py-2">
                  <Edit3 className="w-4 h-4" />
                  Edit profile
                </button>
              ) : (
                <div className="flex gap-3">
                  <button onClick={saveProfile} disabled={saving} className="btn btn-primary px-4 py-2">
                    <Save className="w-4 h-4" />
                    {saving ? "Saving…" : "Save"}
                  </button>

                  <button onClick={() => setEditing(false)} className="btn btn-quiet px-4 py-2">
                    <X className="w-4 h-4" />
                    Cancel
                  </button>
                </div>
              )}
            </div>
          </div>

          <div className="p-8 -mt-16 relative">
            {/* Avatar & Info Section */}
            <div className="flex flex-col md:flex-row gap-8 mb-8">
              {/* Avatar: the player's signal flag until they set a picture */}
              <div className="w-32 h-32 flex-shrink-0 overflow-hidden rounded-[28%] ring-8 ring-panel bg-panel">
                {hasAvatar ? (
                  <img
                    src={form.avatarUrl}
                    alt={profile.username}
                    className="w-full h-full object-cover"
                  />
                ) : (
                  <NameMark name={profile.username} className="w-full h-full" />
                )}
              </div>

              {/* User Info */}
              <div className="flex-1 min-w-0 md:pt-20">
                <div className="mb-4">
                  <h1 className="display text-4xl mb-2">{profile.username}</h1>

                  {/* Bio */}
                  {!editing ? (
                    <p className="text-muted text-base leading-relaxed max-w-[70ch]">
                      {profile.bio || "No bio yet. Choose Edit profile to add one."}
                    </p>
                  ) : (
                    <textarea
                      rows={3}
                      aria-label="Bio"
                      value={form.bio}
                      onChange={(e) =>
                        setForm({ ...form, bio: e.target.value })
                      }
                      placeholder="Tell us about yourself"
                      className="field w-full p-4"
                    />
                  )}
                </div>

                {/* Meta Info */}
                <div className="flex flex-wrap gap-4">
                  {!editing ? (
                    <>
                      {profile.country && (
                        <div className="tag px-3 py-2 text-sm">
                          <MapPin className="w-4 h-4 text-faint" />
                          {profile.country}
                        </div>
                      )}

                      {profile.team && (
                        <div className="tag px-3 py-2 text-sm">
                          <Users className="w-4 h-4 text-faint" />
                          {profile.team.name}
                        </div>
                      )}

                      <div className="tag num px-3 py-2 text-sm">
                        <Calendar className="w-4 h-4 text-faint" />
                        Joined {new Date(profile.createdAt).toLocaleDateString()}
                      </div>
                    </>
                  ) : (
                    <div className="flex flex-col gap-3 w-full max-w-md">
                      <input
                        aria-label="Country"
                        placeholder="Country, e.g. India"
                        value={form.country}
                        onChange={(e) =>
                          setForm({ ...form, country: e.target.value })
                        }
                        className="field p-3"
                      />

                      <input
                        aria-label="Avatar URL"
                        placeholder="Avatar URL (https://…)"
                        value={form.avatarUrl}
                        onChange={(e) =>
                          setForm({ ...form, avatarUrl: e.target.value })
                        }
                        className="field p-3"
                      />
                    </div>
                  )}
                </div>
              </div>
            </div>

            {/* Stats Grid */}
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-6 mb-8">
              <ProfileStat icon={Trophy} value={profile.totalPoints} label="Total points" />
              <ProfileStat
                icon={Flag}
                value={profile.challengesSolved?.length || 0}
                label="Challenges solved"
              />
              <ProfileStat
                icon={Target}
                value={`${Math.round(
                  ((profile.challengesSolved?.length || 0) /
                    Math.max(1, profile.totalPoints / 100)) *
                    100
                )}%`}
                label="Success rate"
              />
            </div>

            {/* Solved Challenges */}
            <div>
              <div className="flex items-center gap-3 mb-6">
                <h2 className="display text-2xl">Solved challenges</h2>
                <span className="ml-auto num text-muted text-sm">
                  {profile.challengesSolved.length} completed
                </span>
              </div>

              {profile.challengesSolved.length > 0 ? (
                <div className="grid gap-3">
                  {profile.challengesSolved.map((c, idx) => (
                    <div
                      key={c.id ?? `${c.name}-${idx}`}
                      className="bg-page border border-line rounded-xl p-5 flex items-center justify-between gap-4"
                    >
                      <div className="flex items-center gap-4 flex-1 min-w-0">
                        <CategoryMark name={c.category} className="w-10 h-10" />

                        <div className="min-w-0">
                          <div className="font-bold text-lg break-words">{c.name}</div>
                          <div className="text-muted text-sm">{c.category}</div>
                        </div>
                      </div>

                      <div className="text-right num whitespace-nowrap">
                        <span className="font-bold text-xl">{c.points}</span>
                        <span className="text-muted text-sm ml-1">pts</span>
                      </div>
                    </div>
                  ))}
                </div>
              ) : (
                <div className="text-center py-12 rounded-xl bg-page border border-line">
                  <Flag className="w-16 h-16 text-faint mx-auto mb-4" strokeWidth={1.25} />
                  <p className="text-ink text-lg">No challenges solved yet.</p>
                  <p className="text-muted text-sm mt-2">
                    Pick one in the CTF Arena to get started.
                  </p>
                </div>
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

/* ==========================================================================
 * Reusable Stat Component
 * ========================================================================== */
function ProfileStat({
  icon: Icon,
  value,
  label,
}: {
  icon: any;
  value: any;
  label: string;
}) {
  return (
    <div className="bg-page border border-line rounded-xl p-6">
      <Icon className="w-8 h-8 text-faint mb-3" strokeWidth={1.5} />
      <div className="display num text-3xl mb-1">{value}</div>
      <p className="text-sm text-muted">{label}</p>
    </div>
  );
}
