"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { Flag, Users, Lock, User, Menu, X, Trophy, Bell } from "lucide-react";
import { useEffect, useState, useRef, useCallback } from "react";
import { Emblem, Wordmark } from "./Brand";
import { NameMark } from "./Mark";
import LogoutButton from "./LogoutButton";
import { apiFetch } from "../lib/api";
import AnnouncementPanel from "./AnnouncementPanel";
import { BACKEND_URL } from "../utils/constants";
import { EVENT_CHANGED } from "../hooks/useEvent";

/* -------------------------------------------------------
 * Announcement Bell (stateless)
 * ------------------------------------------------------- */
function AnnouncementBell({
  onClick,
  unread,
}: {
  onClick: () => void;
  unread: number;
}) {
  return (
    <button
      type="button"
      className="relative p-2.5 rounded-[10px] text-muted hover:text-ink hover:bg-panel transition-colors"
      onClick={onClick}
      aria-label={unread > 0 ? `Announcements, ${unread} unread` : "Announcements"}
    >
      <Bell className="w-5 h-5" />
      {unread > 0 && (
        <span className="num absolute top-0 right-0 bg-alert-fill text-xs px-1.5 rounded-full text-white font-semibold">
          {unread}
        </span>
      )}
    </button>
  );
}

/* -------------------------------------------------------
 * Memoized Nav Item
 * ------------------------------------------------------- */
const NavItemComponent = ({
  href,
  label,
  Icon,
  active,
  onClick,
}: {
  href: string;
  label: string;
  Icon: any;
  active: boolean;
  onClick: () => void;
}) => (
  <Link
    href={href}
    onClick={onClick}
    aria-current={active ? "page" : undefined}
    className={`flex items-center gap-2 px-4 py-2.5 rounded-[10px] font-semibold transition-colors ${
      active
        ? "tab-active"
        : "text-muted hover:text-ink hover:bg-panel"
    }`}
  >
    <Icon className="w-4 h-4" />
    {label}
  </Link>
);

export default function Navbar() {
  const pathname = usePathname();
  const router = useRouter();

  const [user, setUser] = useState<any>(null);
  const [openMenu, setOpenMenu] = useState(false);
  const [openMobile, setOpenMobile] = useState(false);
  const [scrolled, setScrolled] = useState(false);

  const [openAnnouncements, setOpenAnnouncements] = useState(false);
  const [unread, setUnread] = useState(0);

  const dropdownRef = useRef<HTMLDivElement | null>(null);

  /* -------------------------------------------------------
   * Load Authenticated User
   * ------------------------------------------------------- */
  useEffect(() => {
    let active = true;

    const loadUser = async () => {
      try {
        const data = await apiFetch("/auth/me"); // returns JSON directly
        if (!active) return;

        if (data?.user) {
          setUser(data.user);
        }
      } catch {
        // fail silently
      }
    };

    loadUser();
    return () => {
      active = false;
    };
  }, []);

  /* -------------------------------------------------------
   * Unread Announcements + WebSocket Listener
   * ------------------------------------------------------- */
  useEffect(() => {
    // Step 1 — Load unread announcements count
    fetch(`${BACKEND_URL}/announcement/unread`, {
      credentials: "include",
    })
      .then((res) => res.json())
      .then((d) => setUnread(d.unread || 0))
      .catch(() => {});

    /* -------------------------------------------------------
     * Step 2 — Build WS URL
     * ------------------------------------------------------- */
    const wsUrl = BACKEND_URL.replace(/^http/, "ws") // http → ws
      .replace(/^https/, "wss") // https → wss
      .replace(/\/api$/, ""); // remove trailing /api

    /* -------------------------------------------------------
     * Step 3 — Read wsToken cookie (not httpOnly)
     * ------------------------------------------------------- */
    function getCookie(name: string) {
      return document.cookie
        .split("; ")
        .find((row) => row.startsWith(name + "="))
        ?.split("=")[1];
    }

    const wsToken = getCookie("wsToken");

    if (!wsToken) {
      console.warn("❗ WS token missing — WebSocket not connecting.");
      return;
    }

    /* -------------------------------------------------------
     * Step 4 — Connect with token
     * ------------------------------------------------------- */
    const ws = new WebSocket(`${wsUrl}/ws?token=${wsToken}`);

    ws.onopen = () => {
      console.log("🔌 WS connected.");
    };

    ws.onerror = (err) => {
      console.error("❌ WS Error:", err);
    };

    ws.onclose = () => {
      console.warn("⚠️ WS closed.");
    };

    /* -------------------------------------------------------
     * Step 5 — Handle incoming messages
     * ------------------------------------------------------- */
    ws.onmessage = (event) => {
      try {
        const data = JSON.parse(event.data);

        if (data.type === "announcement") {
          setUnread((u) => u + 1);
        } else if (data.type === "event") {
          window.dispatchEvent(new Event(EVENT_CHANGED));
        }
      } catch (err) {
        console.error("WS Parse Error:", err);
      }
    };

    return () => ws.close();
  }, []);

  /* -------------------------------------------------------
   * Reset unread when panel opens
   * ------------------------------------------------------- */
  useEffect(() => {
    if (openAnnouncements) {
      setUnread(0);
    }
  }, [openAnnouncements]);

  /* -------------------------------------------------------
   * Scroll Listener
   * ------------------------------------------------------- */
  useEffect(() => {
    const onScroll = () => {
      setScrolled(window.scrollY > 10);
    };
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  /* -------------------------------------------------------
   * Outside click for dropdown
   * ------------------------------------------------------- */
  useEffect(() => {
    const handler = (e: MouseEvent) => {
      if (!dropdownRef.current) return;
      if (!dropdownRef.current.contains(e.target as Node)) {
        setOpenMenu(false);
      }
    };

    document.addEventListener("mousedown", handler, true);
    return () => document.removeEventListener("mousedown", handler, true);
  }, []);

  const NavItem = useCallback(
    (href: string, label: string, Icon: any) => (
      <NavItemComponent
        href={href}
        label={label}
        Icon={Icon}
        active={pathname === href}
        onClick={() => setOpenMobile(false)}
      />
    ),
    [pathname]
  );

  const toggleMobile = useCallback(() => setOpenMobile((p) => !p), []);
  const toggleDropdown = useCallback(() => setOpenMenu((p) => !p), []);

  /* -------------------------------------------------------
   * UI Render
   * ------------------------------------------------------- */
  return (
    <>
      <nav
        className={`topbar sticky top-0 z-50 border-b transition-colors ${
          scrolled ? "border-line" : "border-transparent"
        }`}
      >
        <div className="max-w-7xl mx-auto px-4 sm:px-6 py-3 flex items-center justify-between">
          {/* LOGO */}
          <button
            type="button"
            className="flex items-center gap-3"
            onClick={() => router.push("/dashboard")}
          >
            <Emblem className="h-9" />
            <Wordmark className="h-6" />
          </button>

          {/* DESKTOP NAV */}
          <div className="hidden md:flex items-center gap-1 text-sm">
            {NavItem("/dashboard", "CTF Arena", Flag)}
            {NavItem("/leaderboard", "Leaderboard", Trophy)}

            {/* Announcement Bell */}
            <AnnouncementBell
              unread={unread}
              onClick={() => setOpenAnnouncements((p) => !p)}
            />
          </div>

          {/* USER DROPDOWN */}
          <div className="hidden md:block relative" ref={dropdownRef}>
            <button
              onClick={toggleDropdown}
              aria-expanded={openMenu}
              className={`flex items-center gap-3 px-3 py-2 rounded-[10px] transition-colors ${
                openMenu ? "bg-raised" : "hover:bg-panel"
              }`}
            >
              <NameMark name={user?.username} className="w-9 h-9" />

              <span className="font-semibold text-ink">
                {user?.username || "guest"}
              </span>
            </button>

            {openMenu && (
              <div className="dialog absolute right-0 mt-3 w-60 py-2 z-[200000] overflow-visible">
                <Link
                  href="/profile"
                  onClick={() => setOpenMenu(false)}
                  className="flex items-center gap-3 px-4 py-2.5 text-ink hover:bg-raised"
                >
                  <User className="w-4 h-4 text-faint" />
                  Profile
                </Link>

                <Link
                  href="/team"
                  onClick={() => setOpenMenu(false)}
                  className="flex items-center gap-3 px-4 py-2.5 text-ink hover:bg-raised"
                >
                  <Users className="w-4 h-4 text-faint" />
                  My team
                </Link>

                {user?.role === "admin" && (
                  <Link
                    href="/admin"
                    onClick={() => setOpenMenu(false)}
                    className="flex items-center gap-3 px-4 py-2.5 text-ink hover:bg-raised"
                  >
                    <Lock className="w-4 h-4 text-faint" />
                    Admin panel
                  </Link>
                )}

                <div className="border-t border-line my-2" />

                <div className="px-3 py-2">
                  <LogoutButton />
                </div>
              </div>
            )}
          </div>

          {/* MOBILE MENU BUTTON */}
          <button
            onClick={toggleMobile}
            aria-label={openMobile ? "Close menu" : "Open menu"}
            className="md:hidden p-2 text-ink hover:bg-panel rounded-[10px]"
          >
            {openMobile ? <X /> : <Menu />}
          </button>
        </div>
      </nav>

      {/* Announcement Panel */}
      <AnnouncementPanel
        open={openAnnouncements}
        onClose={() => setOpenAnnouncements(false)}
      />

      {/* MOBILE MENU */}
      {openMobile && (
        <>
          <div
            className="scrim fixed inset-0 z-40"
            onClick={() => setOpenMobile(false)}
          />

          <div className="fixed top-[70px] left-0 right-0 bottom-0 bg-page z-50 p-6 border-b border-line overflow-y-auto">
            <div className="panel flex items-center gap-3 mb-5 p-4">
              <NameMark name={user?.username} className="w-12 h-12" />
              <div>
                <p className="text-ink font-semibold">
                  {user?.username || "Guest"}
                </p>
                <p className="text-xs text-muted">{user?.role}</p>
              </div>
            </div>

            {NavItem("/dashboard", "CTF Arena", Flag)}
            {NavItem("/leaderboard", "Leaderboard", Trophy)}
            {user?.role === "admin" && NavItem("/admin", "Admin", Lock)}

            <div className="border-t border-line my-4" />

            <Link
              href="/profile"
              onClick={() => setOpenMobile(false)}
              className="flex items-center gap-3 px-4 py-3 rounded-[10px] font-semibold text-muted hover:text-ink hover:bg-panel"
            >
              <User className="w-4 h-4" />
              Profile
            </Link>

            <div className="pt-3">
              <LogoutButton />
            </div>
          </div>
        </>
      )}
    </>
  );
}
