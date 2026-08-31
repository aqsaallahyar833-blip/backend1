import React, { useState, useEffect, useRef } from "react";
import {
  Bell, Check, CheckCheck, X, Smartphone, AlertTriangle,
  Calendar, ArrowRight, ShieldCheck, Trash2, Send, ExternalLink,
  Info, HelpCircle, RefreshCw
} from "lucide-react";
import { NotificationItem } from "../types";
import {
  isNotificationSupported,
  getDeviceNotificationPermission,
  isDeviceNotificationEnabled,
  requestDeviceNotificationPermission,
  sendTestDeviceNotification,
  getNotificationDiagnostics,
  isRunningInIframe
} from "../utils/deviceNotifications";
import { useToast } from "./Toast";

interface FarmNotificationDropdownProps {
  isOpen: boolean;
  onClose: () => void;
  notifications: NotificationItem[];
  onRemoveNotification: (id: string) => void;
  onClearAllNotifications: () => void;
  onResetSampleNotifications?: () => void;
  onNavigate: (page: any) => void;
}

export function FarmNotificationDropdown({
  isOpen,
  onClose,
  notifications,
  onRemoveNotification,
  onClearAllNotifications,
  onResetSampleNotifications,
  onNavigate,
}: FarmNotificationDropdownProps) {
  const { showToast } = useToast();
  const dropdownRef = useRef<HTMLDivElement>(null);
  const [devicePermission, setDevicePermission] = useState<string>("default");
  const [deviceEnabled, setDeviceEnabled] = useState<boolean>(false);
  const [requestingPerm, setRequestingPerm] = useState<boolean>(false);
  const [showPermissionGuide, setShowPermissionGuide] = useState<boolean>(false);
  const [diagnostics, setDiagnostics] = useState(() => getNotificationDiagnostics());

  // Sync device notification status whenever dropdown opens
  useEffect(() => {
    if (isOpen) {
      const diag = getNotificationDiagnostics();
      setDiagnostics(diag);
      setDevicePermission(getDeviceNotificationPermission());
      setDeviceEnabled(isDeviceNotificationEnabled());
    }
  }, [isOpen]);

  // Handle escape key and outside click
  useEffect(() => {
    if (!isOpen) return;

    function handleKeyDown(e: KeyboardEvent) {
      if (e.key === "Escape") {
        onClose();
      }
    }

    function handleClickOutside(e: MouseEvent) {
      if (dropdownRef.current && !dropdownRef.current.contains(e.target as Node)) {
        const bellBtn = document.getElementById("btn-bell-notif");
        if (bellBtn && bellBtn.contains(e.target as Node)) return;
        onClose();
      }
    }

    window.addEventListener("keydown", handleKeyDown);
    document.addEventListener("mousedown", handleClickOutside);

    return () => {
      window.removeEventListener("keydown", handleKeyDown);
      document.removeEventListener("mousedown", handleClickOutside);
    };
  }, [isOpen, onClose]);

  if (!isOpen) return null;

  const handleEnableDeviceNotifications = async () => {
    // If inside iframe, prompt user to open in new tab for direct browser permission
    if (isRunningInIframe()) {
      setShowPermissionGuide(true);
      showToast("Browsers require opening the app in a standalone tab to grant device notifications", "info");
      return;
    }

    setRequestingPerm(true);
    try {
      const res = await requestDeviceNotificationPermission();
      setDevicePermission(res.status);
      setDeviceEnabled(res.enabled);
      setDiagnostics(getNotificationDiagnostics());

      if (res.enabled) {
        showToast("Device notifications connected! You'll receive system alerts on your phone/PC.", "success");
      } else if (res.status === "denied") {
        setShowPermissionGuide(true);
        showToast("Notifications are blocked in your browser settings. See guide below.", "warning");
      } else {
        showToast("Device notifications request completed.", "info");
      }
    } catch (err: any) {
      showToast(`Error: ${err.message}`, "error");
    } finally {
      setRequestingPerm(false);
    }
  };

  const handleSendTest = async (e: React.MouseEvent) => {
    e.stopPropagation();
    try {
      const sent = await sendTestDeviceNotification();
      if (sent) {
        showToast("Test notification sent directly to your device!", "success");
      } else {
        showToast("Could not send device alert. Check browser notification permissions.", "warning");
        setShowPermissionGuide(true);
      }
    } catch (err: any) {
      showToast(`Test error: ${err.message}`, "error");
    }
  };

  const handleOpenInNewTab = () => {
    try {
      window.open(window.location.href, "_blank", "noopener,noreferrer");
    } catch {
      window.location.reload();
    }
  };

  const isBlocked = diagnostics.permission === "denied" || (diagnostics.inIframe && !deviceEnabled);

  return (
    <>
      {/* Backdrop overlay for mobile */}
      <div
        className="notif-backdrop"
        onClick={onClose}
        aria-hidden="true"
      />

      <div
        ref={dropdownRef}
        className="notif-dropdown notif-device-friendly"
        id="notif-dropdown"
        role="dialog"
        aria-label="Farm Notifications"
      >
        {/* Header */}
        <div className="notif-header">
          <div className="notif-header-title">
            <div className="notif-bell-icon">
              <Bell size={15} />
            </div>
            <div>
              <div className="notif-title-row">
                <h4>Farm Notifications</h4>
                {notifications.length > 0 && (
                  <span className="notif-unread-badge" id="badge-unread-count">
                    {notifications.length}
                  </span>
                )}
              </div>
            </div>
          </div>

          <div className="notif-header-actions">
            {notifications.length > 0 && (
              <button
                className="notif-action-btn mark-read-btn"
                id="btn-mark-all-read"
                onClick={() => {
                  onClearAllNotifications();
                  showToast("All notifications marked as read and removed", "info");
                }}
                title="Mark all notifications as read and remove them from this block"
              >
                <CheckCheck size={13} />
                <span>Mark read</span>
              </button>
            )}

            {/* Exit / Close Button */}
            <button
              className="notif-exit-btn"
              id="btn-close-notif"
              onClick={onClose}
              title="Close notifications (Esc)"
              aria-label="Exit notifications"
            >
              <X size={16} />
            </button>
          </div>
        </div>

        {/* Device Notifications Linking Card */}
        <div className="notif-device-card">
          <div className="device-card-left">
            <div className={`device-icon-wrap ${deviceEnabled ? "active" : isBlocked ? "blocked" : ""}`}>
              <Smartphone size={16} />
            </div>
            <div className="device-text">
              <div className="device-title-line">
                <strong>
                  {deviceEnabled
                    ? "Device Alerts Active"
                    : isBlocked
                    ? "Browser Blocked / Sandbox"
                    : "Link Device Notifications"}
                </strong>
                <button
                  className="device-help-icon-btn"
                  onClick={() => setShowPermissionGuide(prev => !prev)}
                  title="Why are notifications blocked or how to connect?"
                >
                  <HelpCircle size={13} />
                </button>
              </div>
              <p>
                {deviceEnabled
                  ? "Native device push active (alerts arrive when closed)"
                  : diagnostics.inIframe
                  ? "Open in standalone tab to permit real device push"
                  : isBlocked
                  ? "Blocked in browser permissions — click help to fix"
                  : "Receive push alerts on phone/PC without opening the software"}
              </p>
            </div>
          </div>

          <div className="device-card-actions">
            {!deviceEnabled ? (
              <div className="device-btn-group">
                {diagnostics.inIframe ? (
                  <button
                    className="btn-open-tab-notif"
                    onClick={handleOpenInNewTab}
                    title="Open app in full window to allow device notifications"
                  >
                    <ExternalLink size={11} />
                    <span>Open in Tab</span>
                  </button>
                ) : (
                  <button
                    className="btn-enable-device-notif"
                    id="btn-enable-device-notif"
                    onClick={handleEnableDeviceNotifications}
                    disabled={requestingPerm}
                  >
                    {requestingPerm ? "Connecting..." : isBlocked ? "Fix Permission" : "Enable Push"}
                  </button>
                )}
              </div>
            ) : (
              <button
                className="btn-test-device-notif"
                id="btn-test-device-notif"
                onClick={handleSendTest}
                title="Send a sample alert to verify phone/laptop system notifications"
              >
                <Send size={11} />
                <span>Test Alert</span>
              </button>
            )}
          </div>
        </div>

        {/* Why notifications are blocked explanation banner & accordion */}
        {showPermissionGuide && (
          <div className="notif-permission-guide" id="notif-permission-guide">
            <div className="guide-header">
              <div className="guide-title">
                <Info size={14} className="guide-icon" />
                <span>Why are notifications blocked by the browser?</span>
              </div>
              <button
                className="guide-close-btn"
                onClick={() => setShowPermissionGuide(false)}
                title="Dismiss guide"
              >
                <X size={13} />
              </button>
            </div>

            <div className="guide-body">
              <div className="guide-point">
                <strong>1. Embedded Preview Sandbox</strong>
                <p>
                  Modern web browsers automatically disable notification permissions inside preview iframes for user privacy.
                  Opening the app in a <b>full new tab</b> resolves this immediately.
                </p>
                {diagnostics.inIframe && (
                  <button className="guide-action-tab-btn" onClick={handleOpenInNewTab}>
                    <ExternalLink size={12} />
                    <span>Open App in Full Browser Tab</span>
                  </button>
                )}
              </div>

              <div className="guide-point">
                <strong>2. Browser Site Settings (Permissions)</strong>
                <p>
                  If you previously tapped "Block", click the <b>🔒 Lock / Tune icon</b> on the left of your browser URL bar &rarr; <b>Site Settings</b> &rarr; Change <b>Notifications</b> to <b>Allow</b> &rarr; Reload the page.
                </p>
              </div>

              <div className="guide-point">
                <strong>3. Real Background Notification Dispatch</strong>
                <p>
                  Once allowed, the Service Worker delivers push notifications to your Windows/Mac/Android/iOS notification shade for PD checks, calving, heat, and vaccination reminders.
                </p>
              </div>
            </div>
          </div>
        )}

        {/* Notifications List Body */}
        <div className="notif-body">
          {notifications.length === 0 ? (
            <div className="notif-empty-state" id="notif-empty-state">
              <div className="empty-icon-circle">
                <ShieldCheck size={28} />
              </div>
              <h5>All Caught Up!</h5>
              <p>
                No pending farm notifications. As new health, breeding, or milk withdrawal reminders occur, they will appear here.
              </p>
              {onResetSampleNotifications && (
                <button
                  className="notif-reset-demo-btn"
                  onClick={onResetSampleNotifications}
                  title="Reload default farm reminder notifications"
                >
                  <RefreshCw size={12} />
                  <span>Restore Sample Alerts</span>
                </button>
              )}
            </div>
          ) : (
            notifications.map((n) => (
              <div
                key={n.id}
                className={`notif-item notif-tone-${n.tone || "orange"}`}
                id={`notif-item-${n.id}`}
                onClick={() => {
                  onRemoveNotification(n.id);
                  if (n.targetPage) onNavigate(n.targetPage);
                  onClose();
                }}
                title="Click to view & dismiss notification"
              >
                <span className={`dot ${n.tone || "orange"}`} title={`Tone: ${n.tone}`}></span>

                <div className="notif-item-content">
                  <div className="notif-item-top">
                    <b>{n.title}</b>
                    {n.targetPage && (
                      <span className="notif-page-tag">{n.targetPage}</span>
                    )}
                  </div>
                  <p>{n.message}</p>
                  <div className="notif-meta-row">
                    <small className="notif-date">
                      <Calendar size={10} style={{ display: "inline", marginRight: "3px" }} />
                      {n.date}
                    </small>
                  </div>
                </div>

                {/* Individual Action: Mark read and immediately remove */}
                <div className="notif-item-actions" onClick={(e) => e.stopPropagation()}>
                  <button
                    className="item-mark-read-btn"
                    id={`btn-mark-read-${n.id}`}
                    onClick={() => {
                      onRemoveNotification(n.id);
                      showToast(`Removed "${n.title}" from notifications`, "info");
                    }}
                    title="Mark read and remove from this block"
                  >
                    <Check size={12} />
                    <span>Mark read</span>
                  </button>

                  <button
                    className="item-dismiss-btn"
                    onClick={() => {
                      onRemoveNotification(n.id);
                      showToast(`Dismissed "${n.title}"`, "info");
                    }}
                    title="Dismiss alert"
                    aria-label="Dismiss alert"
                  >
                    <X size={13} />
                  </button>
                </div>
              </div>
            ))
          )}
        </div>

        {/* Footer */}
        <div className="notif-footer">
          <div className="notif-footer-inner">
            <button
              className="link notif-all-reminders-btn"
              id="btn-view-all-reminders"
              onClick={() => {
                onNavigate("Tasks & Reminders");
                onClose();
              }}
            >
              <span>View All Reminders</span>
              <ArrowRight size={13} />
            </button>
          </div>
        </div>
      </div>
    </>
  );
}
