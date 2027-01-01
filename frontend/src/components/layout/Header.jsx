
import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext.jsx';
import { useProfile } from '../../context/ProfileContext';
import { getMyNotifications, markAllCampusNotificationsRead, markCampusNotificationRead } from '../../services/api';

import {
  Bell,
  Menu,
  Search,
  ChevronDown,
  UserRound,
  Settings,
  LogOut,
  X,
  Heart,
  MessageCircle,
  Megaphone,
  Users,
  LoaderCircle,
} from 'lucide-react';

export default function Header({ onMenuClick }) {
  const navigate = useNavigate();
  const { getToken } = useAuth();
  const { profile } = useProfile();

  const [profileMenuOpen, setProfileMenuOpen] = useState(false);
  const [notificationsOpen, setNotificationsOpen] = useState(false);
  const [notifications, setNotifications] = useState([]);
  const [unreadCount, setUnreadCount] = useState(0);
  const [notificationsLoading, setNotificationsLoading] = useState(false);
  const [notificationAction, setNotificationAction] = useState(false);

  useEffect(() => {
    if (!notificationsOpen) return undefined;
    let active = true;
    setNotificationsLoading(true);
    getToken().then((token) => getMyNotifications(token, { limit: 10 })).then((result) => {
      if (!active) return;
      setNotifications(result.notifications || []);
      setUnreadCount(result.unreadCount || 0);
    }).catch((error) => {
      if (active) console.error('Notification loading error:', error);
    }).finally(() => { if (active) setNotificationsLoading(false); });
    return () => { active = false; };
  }, [notificationsOpen, getToken]);

  // Generate initials from the student's profile name.
  const initials =
    profile?.name
      ?.trim()
      .split(/\s+/)
      .filter(Boolean)
      .slice(0, 2)
      .map((part) => part[0].toUpperCase())
      .join('') || 'ST';

  function goToProfile() {
    setProfileMenuOpen(false);
    navigate('/profile');
  }

  function goToSettings() {
    setProfileMenuOpen(false);
    navigate('/settings');
  }

  function toggleNotifications() {
    setNotificationsOpen((previous) => !previous);
    setProfileMenuOpen(false);
  }

  function toggleProfileMenu() {
    setProfileMenuOpen((previous) => !previous);
    setNotificationsOpen(false);
  }

  function closeMenus() {
    setProfileMenuOpen(false);
    setNotificationsOpen(false);
  }

  async function openNotification(notification) {
    try {
      if (!notification.readAt) {
        const token = await getToken();
        await markCampusNotificationRead(notification._id, token);
        setNotifications((current) => current.map((item) => item._id === notification._id ? { ...item, readAt: new Date().toISOString() } : item));
        setUnreadCount((count) => Math.max(0, count - 1));
      }
      closeMenus();
      if (notification.link) navigate(notification.link);
    } catch (error) {
      console.error('Could not mark notification as read:', error);
      closeMenus();
      if (notification.link) navigate(notification.link);
    }
  }

  async function markAllRead() {
    if (!unreadCount || notificationAction) return;
    setNotificationAction(true);
    try {
      const token = await getToken();
      await markAllCampusNotificationsRead(token);
      const readAt = new Date().toISOString();
      setNotifications((current) => current.map((item) => ({ ...item, readAt: item.readAt || readAt })));
      setUnreadCount(0);
    } catch (error) { console.error('Could not mark notifications as read:', error); }
    finally { setNotificationAction(false); }
  }

  const notificationIcon = (type) => type === 'like' ? Heart : type === 'comment' || type === 'reply' ? MessageCircle : type === 'follower' ? Users : type === 'announcement' ? Megaphone : Bell;

  return (
    <header className="sticky top-0 z-30 flex h-[76px] items-center justify-between gap-4 border-b border-slate-200 bg-white/95 px-4 backdrop-blur sm:px-6 lg:px-8">
      {/* Left section: Menu and search */}
      <div className="flex min-w-0 flex-1 items-center gap-3">
        <button
          type="button"
          aria-label="Open navigation menu"
          onClick={onMenuClick}
          className="rounded-xl border border-slate-200 p-2 text-slate-600 transition hover:bg-slate-50 lg:hidden"
        >
          <Menu size={21} />
        </button>

        <div className="relative hidden w-full max-w-md sm:block">
          <Search
            size={19}
            className="absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400"
          />

          <input
            type="search"
            placeholder="Search resources, events, students..."
            aria-label="Search CampusLoop"
            className="w-full rounded-xl border border-slate-200 bg-slate-50 py-2.5 pl-11 pr-4 text-sm outline-none transition placeholder:text-slate-400 focus:border-indigo-400 focus:bg-white focus:ring-4 focus:ring-indigo-50"
          />
        </div>

        <p className="truncate text-sm font-bold text-indigo-600 sm:hidden">
          CampusLoop
        </p>
      </div>

      {/* Right section: Notifications and profile */}
      <div className="flex shrink-0 items-center gap-2 sm:gap-4">
        {/* Notifications */}
        <div className="relative">
          <button
            type="button"
            aria-label="Notifications"
            aria-expanded={notificationsOpen}
            onClick={toggleNotifications}
            className={`relative rounded-xl border p-2.5 transition ${
              notificationsOpen
                ? 'border-indigo-200 bg-indigo-50 text-indigo-600'
                : 'border-slate-200 text-slate-600 hover:bg-slate-50'
            }`}
          >
            <Bell size={20} />

            {unreadCount > 0 && <span className="absolute -right-1 -top-1 flex min-h-4 min-w-4 items-center justify-center rounded-full border-2 border-white bg-rose-500 px-1 text-[9px] font-bold text-white">{unreadCount > 9 ? '9+' : unreadCount}</span>}
          </button>

          {notificationsOpen && (
            <div className="absolute right-0 top-14 z-50 w-[min(320px,calc(100vw-2rem))] overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-xl">
              <div className="flex items-center justify-between border-b border-slate-100 px-4 py-3">
                <div>
                  <h3 className="text-sm font-bold text-slate-900">
                    Notifications
                  </h3>

                  <p className="mt-0.5 text-xs text-slate-500">{unreadCount ? `${unreadCount} unread update${unreadCount === 1 ? '' : 's'}` : 'You’re all caught up'}</p>
                </div>
                <button type="button" disabled={!unreadCount || notificationAction} onClick={markAllRead} className="mr-2 text-[11px] font-semibold text-indigo-600 hover:text-indigo-800 disabled:cursor-default disabled:text-slate-300">{notificationAction ? 'Saving…' : 'Mark all read'}</button>
                <button
                  type="button"
                  onClick={() => setNotificationsOpen(false)}
                  aria-label="Close notifications"
                  className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-100"
                >
                  <X size={16} />
                </button>
              </div>

              <div className="max-h-[min(420px,65vh)] overflow-y-auto p-2">{notificationsLoading ? <div className="flex items-center justify-center gap-2 p-8 text-xs text-slate-500"><LoaderCircle size={15} className="animate-spin" />Loading updates…</div> : notifications.length ? notifications.map((notification) => { const Icon = notificationIcon(notification.type); return <button key={notification._id} type="button" onClick={() => openNotification(notification)} className={`flex w-full items-start gap-3 rounded-xl p-3 text-left transition hover:bg-slate-50 ${notification.readAt ? '' : 'bg-indigo-50/60'}`}><div className={`mt-0.5 flex h-9 w-9 shrink-0 items-center justify-center rounded-xl ${notification.type === 'like' ? 'bg-rose-50 text-rose-500' : notification.type === 'announcement' ? 'bg-amber-50 text-amber-600' : 'bg-indigo-50 text-indigo-600'}`}><Icon size={17} /></div><span className="min-w-0 flex-1"><span className="block text-xs font-bold text-slate-800">{notification.title}</span><span className="mt-1 block line-clamp-2 text-[11px] leading-4 text-slate-500">{notification.message}</span><time className="mt-1 block text-[10px] text-slate-400">{notification.createdAt ? new Date(notification.createdAt).toLocaleString('en-IN', { dateStyle: 'medium', timeStyle: 'short' }) : ''}</time></span>{!notification.readAt && <span className="mt-1.5 h-2 w-2 shrink-0 rounded-full bg-indigo-500" />}</button> }) : <div className="px-4 py-9 text-center"><Bell size={22} className="mx-auto text-slate-300" /><p className="mt-2 text-sm font-semibold text-slate-700">No notifications yet</p><p className="mt-1 text-xs text-slate-500">Likes, replies, follows, and campus notices will appear here.</p></div>}</div>

              <div className="border-t border-slate-100 p-3"><button type="button" onClick={() => { closeMenus(); navigate('/feed'); }} className="w-full rounded-xl bg-indigo-50 py-2.5 text-xs font-bold text-indigo-600 transition hover:bg-indigo-100">Open Campus Feed</button></div>
            </div>
          )}
        </div>

        <div className="hidden h-8 w-px bg-slate-200 sm:block" />

        {/* Student profile dropdown */}
        <div className="relative">
          <button
            type="button"
            aria-label="Open student profile menu"
            aria-expanded={profileMenuOpen}
            onClick={toggleProfileMenu}
            className={`flex items-center gap-2 rounded-xl p-1.5 transition ${
              profileMenuOpen ? 'bg-indigo-50' : 'hover:bg-slate-50'
            }`}
          >
            {/* Profile initials */}
            <div className="flex h-10 w-10 items-center justify-center rounded-full border-2 border-indigo-100 bg-gradient-to-br from-indigo-500 to-violet-600 text-sm font-bold text-white shadow-sm">
              {initials}
            </div>

            <div className="hidden text-left md:block">
              <p className="max-w-36 truncate text-sm font-semibold text-slate-800">
                {profile?.name || 'Student User'}
              </p>

              <p className="text-xs text-slate-500">
                {profile?.year || 'Campus Member'}
              </p>
            </div>

            <ChevronDown
              size={16}
              className={`hidden text-slate-400 transition-transform md:block ${
                profileMenuOpen ? 'rotate-180' : ''
              }`}
            />
          </button>

          {/* Profile dropdown menu */}
          {profileMenuOpen && (
            <div className="absolute right-0 top-14 z-50 w-64 overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-xl">
              <div className="border-b border-slate-100 bg-gradient-to-br from-indigo-50 to-violet-50 p-4">
                <div className="flex items-center gap-3">
                  <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-full bg-gradient-to-br from-indigo-500 to-violet-600 text-sm font-bold text-white">
                    {initials}
                  </div>

                  <div className="min-w-0">
                    <p className="truncate text-sm font-bold text-slate-900">
                      {profile?.name || 'Student User'}
                    </p>

                    <p className="truncate text-xs text-slate-500">
                      {profile?.headline || 'Campus Member'}
                    </p>
                  </div>
                </div>

                {profile?.email && (
                  <p className="mt-3 truncate text-xs text-slate-500">
                    {profile.email}
                  </p>
                )}
              </div>

              <div className="p-2">
                <button
                  type="button"
                  onClick={goToProfile}
                  className="flex w-full items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-medium text-slate-700 transition hover:bg-indigo-50 hover:text-indigo-700"
                >
                  <UserRound size={18} />
                  <span>View Profile</span>
                </button>

                <button
                  type="button"
                  onClick={goToSettings}
                  className="flex w-full items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-medium text-slate-700 transition hover:bg-indigo-50 hover:text-indigo-700"
                >
                  <Settings size={18} />
                  <span>Settings</span>
                </button>
              </div>

              <div className="border-t border-slate-100 p-2">
                <button
                  type="button"
                  onClick={() => {
                    closeMenus();
                    navigate('/profile');
                  }}
                  className="flex w-full items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-medium text-rose-600 transition hover:bg-rose-50"
                >
                  <LogOut size={18} />
                  <span>Back to My Profile</span>
                </button>
              </div>
            </div>
          )}
        </div>
      </div>

      {/* Close menus when clicking outside */}
      {(profileMenuOpen || notificationsOpen) && (
        <button
          type="button"
          aria-label="Close open menus"
          className="fixed inset-0 z-20 cursor-default"
          onClick={closeMenus}
        />
      )}
    </header>
  );
}
