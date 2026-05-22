import React, { useContext, useState, useEffect, useCallback } from 'react';
import { DataContext } from '../contexts/DataContext';
import { markNotificationRead } from '../../api';

const DEFAULT_NOTIFICATION_SETTINGS = {
  securityAlerts: true,
  transactionAlerts: true,
  priceAlerts: false,
  newsletter: false,
  emailDelivery: true,
  pushDelivery: true,
};

const Notifications = () => {
  const {
    notificationsDataState,
    userSettingsState,
    markAllNotificationsRead,
    notificationSettings,
    saveNotificationSettings,
  } = useContext(DataContext);
  const [marking, setMarking] = useState(false);
  const [markError, setMarkError] = useState('');
  const [prefs, setPrefs] = useState(DEFAULT_NOTIFICATION_SETTINGS);
  const [savingPrefs, setSavingPrefs] = useState(false);

  useEffect(() => {
    if (notificationSettings) {
      setPrefs({ ...DEFAULT_NOTIFICATION_SETTINGS, ...notificationSettings });
    }
  }, [notificationSettings]);

  const unreadCount = notificationsDataState.filter((n) => !n.read && n.id !== '__support_unread__').length;

  const handleMarkAllRead = async () => {
    if (marking || unreadCount === 0) return;
    setMarkError('');
    setMarking(true);
    try {
      await markAllNotificationsRead();
    } catch (err) {
      setMarkError(err?.message || 'Could not mark notifications as read.');
    } finally {
      setMarking(false);
    }
  };

  const handleMarkOneRead = async (n) => {
    if (n.read || n.id === '__support_unread__') return;
    try {
      await markNotificationRead(n.id);
    } catch (_) { /* badge refresh on next poll */ }
  };

  const updatePref = useCallback(async (key, value) => {
    const next = { ...prefs, [key]: value };
    setPrefs(next);
    setSavingPrefs(true);
    try {
      await saveNotificationSettings(next);
    } finally {
      setSavingPrefs(false);
    }
  }, [prefs, saveNotificationSettings]);

  const Toggle = ({ prefKey, label, description }) => (
    <div className="p-4 bg-gray-800 rounded-lg">
      <div className="flex items-center justify-between">
        <div>
          <div className="font-semibold">{label}</div>
          {description && <div className="text-sm text-gray-400">{description}</div>}
        </div>
        <label className="toggle-switch">
          <input
            type="checkbox"
            checked={!!prefs[prefKey]}
            disabled={savingPrefs}
            onChange={(e) => updatePref(prefKey, e.target.checked)}
          />
          <span className="toggle-slider" />
        </label>
      </div>
    </div>
  );

  return (
    <div className="page-content active">
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <div className="table-container p-6">
          <h3 className="text-xl font-bold mb-4">Notification Settings</h3>
          <div className="space-y-4">
            <Toggle prefKey="securityAlerts" label="Security Alerts" description="Login attempts and security updates" />
            <Toggle prefKey="transactionAlerts" label="Transaction Notifications" description="Deposits, withdrawals, and trades" />
            <Toggle prefKey="priceAlerts" label="Price Alerts" description="Cryptocurrency price movements" />
            <Toggle prefKey="newsletter" label="Newsletter" description="Weekly updates and news" />
          </div>
          {savingPrefs && <p className="text-sm text-gray-500 mt-3">Saving preferences…</p>}
        </div>
        <div className="table-container p-6">
          <h3 className="text-xl font-bold mb-4">Delivery Methods</h3>
          <div className="space-y-4">
            <Toggle
              prefKey="emailDelivery"
              label="Email Notifications"
              description={userSettingsState.email ? `${userSettingsState.email.slice(0, 1)}***@${userSettingsState.email.split('@')[1] || 'email'}` : 'Account email'}
            />
            <Toggle prefKey="pushDelivery" label="Push Notifications" description="In-app alerts while you are signed in" />
          </div>
        </div>
      </div>
      <div className="table-container p-6 mt-6">
        <div className="flex items-center justify-between mb-4">
          <h3 className="text-xl font-bold">
            Recent Notifications
            {unreadCount > 0 && (
              <span className="ml-2 text-sm font-semibold text-yellow-400">({unreadCount} unread)</span>
            )}
          </h3>
          <button
            type="button"
            className="btn-action btn-secondary"
            style={{ padding: '8px 16px', fontSize: '0.875rem', borderRadius: '8px', flex: '0 0 auto' }}
            onClick={handleMarkAllRead}
            disabled={marking || unreadCount === 0}
          >
            {marking ? 'Marking…' : 'Mark All as Read'}
          </button>
        </div>
        {markError && (
          <div className="mb-4 p-3 bg-red-900/20 border border-red-700/30 rounded-lg text-red-400 text-sm flex items-center gap-2">
            <i className="fas fa-exclamation-circle" /> {markError}
          </div>
        )}
        <div className="notification-list">
          {notificationsDataState.length === 0 ? (
            <div className="text-center text-gray-500 py-8">
              <i className="fas fa-bell-slash text-3xl mb-3 block" />
              <div className="text-sm">You are all caught up — no notifications yet.</div>
            </div>
          ) : (
            notificationsDataState.map((n) => (
              <div
                key={n.id}
                role="button"
                tabIndex={0}
                className={`notification-item ${n.read ? 'opacity-60' : ''}`}
                onClick={() => handleMarkOneRead(n)}
                onKeyDown={(e) => e.key === 'Enter' && handleMarkOneRead(n)}
              >
                <i
                  className={`notification-icon fas ${
                    n.kind === 'security' ? 'fa-shield-alt text-red-400' :
                    n.kind === 'transaction' ? 'fa-exchange-alt text-green-400' :
                    n.kind === 'message' ? 'fa-comment-dots text-blue-400' :
                    n.kind === 'system' ? 'fa-cog text-yellow-400' :
                    'fa-info-circle'
                  }`}
                />
                <div className="notification-content">
                  <p className="notification-message">{n.message}</p>
                  <span className="notification-time">
                    {new Date(n.timestamp).toLocaleString(undefined, { timeZone: userSettingsState.timezone })}
                  </span>
                </div>
              </div>
            ))
          )}
        </div>
      </div>
    </div>
  );
};

export default Notifications;
