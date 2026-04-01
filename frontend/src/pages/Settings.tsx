import React, { useState, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import { api, useAuth } from "@/contexts/AuthContext";
import { AppLayout } from "@/components/AppLayout";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Switch } from "@/components/ui/switch";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { toast } from "sonner";
import { Settings2, Hash, Bot, Send, UserPlus, Trash2, CheckCircle2, XCircle, Link2 } from "lucide-react";

interface SlackSettings {
  webhook_url: string;
  bot_token: string;
  bot_token_masked: string;
  default_channel: string;
  notifications_enabled: boolean;
  app_url: string;
}

interface UserMapping {
  user_id: string;
  slack_user_id: string;
  user_name: string;
}

interface AppUser {
  user_id: string;
  name: string;
  email: string;
  team?: string;
}

export default function SettingsPage() {
  const { user } = useAuth();
  const navigate = useNavigate();

  // Redirect non-admins
  useEffect(() => {
    if (user && user.role !== "ADMIN") {
      navigate("/dashboard", { replace: true });
    }
  }, [user, navigate]);

  const [settings, setSettings] = useState<SlackSettings>({
    webhook_url: "",
    bot_token: "",
    bot_token_masked: "",
    default_channel: "",
    notifications_enabled: false,
    app_url: "",
  });
  const [mappings, setMappings] = useState<UserMapping[]>([]);
  const [users, setUsers] = useState<AppUser[]>([]);
  const [saving, setSaving] = useState(false);
  const [testing, setTesting] = useState(false);
  const [testResult, setTestResult] = useState<{ success: boolean; message: string } | null>(null);
  const [newMappingUserId, setNewMappingUserId] = useState("");
  const [newMappingSlackId, setNewMappingSlackId] = useState("");
  const [botTokenInput, setBotTokenInput] = useState("");
  const [showBotToken, setShowBotToken] = useState(false);

  useEffect(() => {
    loadAll();
  }, []);

  const loadAll = () => {
    Promise.all([
      api.get("/api/settings/slack"),
      api.get("/api/settings/slack/mappings"),
      api.get("/api/users"),
    ]).then(([settingsRes, mappingsRes, usersRes]) => {
      setSettings(settingsRes.data);
      setMappings(mappingsRes.data);
      setUsers(usersRes.data);
    }).catch(() => toast.error("Failed to load settings"));
  };

  const saveSettings = async () => {
    setSaving(true);
    try {
      const payload: Record<string, any> = {
        webhook_url: settings.webhook_url,
        default_channel: settings.default_channel,
        notifications_enabled: settings.notifications_enabled,
        app_url: settings.app_url,
      };
      // Only send bot_token if user typed a new one
      if (botTokenInput.trim()) {
        payload.bot_token = botTokenInput.trim();
      }
      const res = await api.put("/api/settings/slack", payload);
      setSettings(res.data);
      setBotTokenInput("");
      setShowBotToken(false);
      toast.success("Slack settings saved");
    } catch {
      toast.error("Failed to save settings");
    } finally {
      setSaving(false);
    }
  };

  const testWebhook = async () => {
    if (!settings.webhook_url?.trim()) {
      toast.error("Enter a webhook URL first");
      return;
    }
    // Auto-save before testing so the backend has the latest URL
    setSaving(true);
    try {
      const payload: Record<string, any> = {
        webhook_url: settings.webhook_url,
        default_channel: settings.default_channel,
        notifications_enabled: settings.notifications_enabled,
        app_url: settings.app_url,
      };
      if (botTokenInput.trim()) {
        payload.bot_token = botTokenInput.trim();
      }
      const saveRes = await api.put("/api/settings/slack", payload);
      setSettings(saveRes.data);
      setBotTokenInput("");
    } catch {
      toast.error("Failed to save settings before testing");
      setSaving(false);
      return;
    } finally {
      setSaving(false);
    }

    // Now test
    setTesting(true);
    setTestResult(null);
    try {
      const res = await api.post("/api/settings/slack/test");
      setTestResult(res.data);
      if (res.data.success) {
        toast.success("Test message sent to Slack!");
      } else {
        toast.error(res.data.message || "Test failed");
      }
    } catch {
      setTestResult({ success: false, message: "Request failed" });
      toast.error("Failed to send test");
    } finally {
      setTesting(false);
    }
  };

  const addMapping = async () => {
    if (!newMappingUserId || !newMappingSlackId.trim()) return;
    const user = users.find((u) => u.user_id === newMappingUserId);
    try {
      await api.put(`/api/settings/slack/mappings/${newMappingUserId}`, {
        slack_user_id: newMappingSlackId.trim(),
        user_name: user?.name || "Unknown",
      });
      setNewMappingUserId("");
      setNewMappingSlackId("");
      const res = await api.get("/api/settings/slack/mappings");
      setMappings(res.data);
      toast.success("Mapping saved");
    } catch {
      toast.error("Failed to save mapping");
    }
  };

  const deleteMapping = async (userId: string) => {
    try {
      await api.delete(`/api/settings/slack/mappings/${userId}`);
      setMappings((prev) => prev.filter((m) => m.user_id !== userId));
      toast.success("Mapping removed");
    } catch {
      toast.error("Failed to remove mapping");
    }
  };

  const unmappedUsers = users.filter(
    (u) => !mappings.some((m) => m.user_id === u.user_id)
  );

  return (
    <AppLayout>
      <div className="max-w-3xl mx-auto py-8 px-4 sm:px-6" data-testid="settings-page">
        {/* Page Header */}
        <div className="flex items-center gap-3 mb-8">
          <div className="w-10 h-10 bg-black rounded-sm flex items-center justify-center">
            <Settings2 className="w-5 h-5 text-white" />
          </div>
          <div>
            <h1
              className="text-2xl font-black tracking-tight"
              style={{ fontFamily: "var(--font-heading)" }}
              data-testid="settings-title"
            >
              Slack Integration
            </h1>
            <p className="text-sm text-gray-500">
              Configure notifications and user mappings
            </p>
          </div>
        </div>

        {/* Webhook Configuration */}
        <section className="border border-black/10 rounded-sm mb-6" data-testid="slack-webhook-section">
          <div className="p-5 border-b border-black/10 bg-gray-50/50">
            <div className="flex items-center gap-2">
              <Hash className="w-4 h-4 text-gray-500" />
              <h2 className="text-sm font-bold uppercase tracking-wider">
                Webhook Configuration
              </h2>
            </div>
          </div>
          <div className="p-5 space-y-4">
            <div>
              <label className="text-xs font-semibold text-gray-600 mb-1.5 block">
                Incoming Webhook URL
              </label>
              <Input
                value={settings.webhook_url}
                onChange={(e) =>
                  setSettings({ ...settings, webhook_url: e.target.value })
                }
                placeholder="https://hooks.slack.com/services/T00000000/B00000000/XXXXXXXX"
                className="text-sm rounded-sm border-black/15 font-mono"
                data-testid="webhook-url-input"
              />
              <p className="text-[11px] text-gray-400 mt-1">
                Create at: Slack App &rarr; Incoming Webhooks &rarr; Add New Webhook
              </p>
            </div>

            <div>
              <label className="text-xs font-semibold text-gray-600 mb-1.5 block">
                Default Channel
              </label>
              <Input
                value={settings.default_channel}
                onChange={(e) =>
                  setSettings({ ...settings, default_channel: e.target.value })
                }
                placeholder="#project-updates"
                className="text-sm rounded-sm border-black/15"
                data-testid="default-channel-input"
              />
            </div>

            <div>
              <label className="text-xs font-semibold text-gray-600 mb-1.5 block">
                App URL (for issue links in notifications)
              </label>
              <Input
                value={settings.app_url}
                onChange={(e) =>
                  setSettings({ ...settings, app_url: e.target.value })
                }
                placeholder="https://deadline-master-14.preview.emergentagent.com"
                className="text-sm rounded-sm border-black/15 font-mono"
                data-testid="app-url-input"
              />
              <p className="text-[11px] text-gray-400 mt-1">
                Used to generate clickable issue links in Slack notifications
              </p>
            </div>

            <div className="flex items-center justify-between py-2">
              <div>
                <p className="text-sm font-medium">Enable Notifications</p>
                <p className="text-[11px] text-gray-400">
                  Send status changes, assignments, mentions, and due date reminders
                </p>
              </div>
              <Switch
                checked={settings.notifications_enabled}
                onCheckedChange={(v) =>
                  setSettings({ ...settings, notifications_enabled: v })
                }
                data-testid="notifications-toggle"
              />
            </div>
          </div>
        </section>

        {/* Bot Token (for DMs) */}
        <section className="border border-black/10 rounded-sm mb-6" data-testid="slack-bot-section">
          <div className="p-5 border-b border-black/10 bg-gray-50/50">
            <div className="flex items-center gap-2">
              <Bot className="w-4 h-4 text-gray-500" />
              <h2 className="text-sm font-bold uppercase tracking-wider">
                Bot Token (for DMs)
              </h2>
            </div>
          </div>
          <div className="p-5 space-y-3">
            <p className="text-xs text-gray-500">
              Optional. Provide a Bot User OAuth Token (xoxb-...) to enable direct messages
              to users when they are @mentioned. Requires <code className="text-[11px] bg-gray-100 px-1 py-0.5 rounded">chat:write</code> scope.
            </p>
            {settings.bot_token_masked && !showBotToken ? (
              <div className="flex items-center gap-2">
                <code className="text-sm bg-gray-100 px-3 py-1.5 rounded-sm flex-1 font-mono text-gray-600">
                  {settings.bot_token_masked}
                </code>
                <button
                  onClick={() => setShowBotToken(true)}
                  className="text-xs text-black underline hover:no-underline"
                  data-testid="change-bot-token-btn"
                >
                  Change
                </button>
              </div>
            ) : (
              <Input
                value={botTokenInput}
                onChange={(e) => setBotTokenInput(e.target.value)}
                placeholder="xoxb-your-bot-token"
                className="text-sm rounded-sm border-black/15 font-mono"
                data-testid="bot-token-input"
              />
            )}
          </div>
        </section>

        {/* Save + Test buttons */}
        <div className="flex items-center gap-3 mb-8">
          <button
            onClick={saveSettings}
            disabled={saving}
            className="px-5 py-2 bg-black text-white text-sm font-semibold rounded-sm hover:bg-black/90 disabled:opacity-50 transition-colors"
            data-testid="save-settings-btn"
          >
            {saving ? "Saving..." : "Save Settings"}
          </button>
          <button
            onClick={testWebhook}
            disabled={testing || !settings.webhook_url}
            className="flex items-center gap-2 px-4 py-2 border border-black/15 text-sm font-semibold rounded-sm hover:bg-gray-50 disabled:opacity-40 transition-colors"
            data-testid="test-webhook-btn"
          >
            <Send className="w-3.5 h-3.5" />
            {testing ? "Sending..." : "Test Webhook"}
          </button>
          {testResult && (
            <span
              className={`flex items-center gap-1 text-xs font-medium ${
                testResult.success ? "text-green-600" : "text-red-600"
              }`}
              data-testid="test-result"
            >
              {testResult.success ? (
                <CheckCircle2 className="w-3.5 h-3.5" />
              ) : (
                <XCircle className="w-3.5 h-3.5" />
              )}
              {testResult.message}
            </span>
          )}
        </div>

        {/* User Slack Mappings */}
        <section className="border border-black/10 rounded-sm" data-testid="slack-mappings-section">
          <div className="p-5 border-b border-black/10 bg-gray-50/50">
            <div className="flex items-center gap-2">
              <UserPlus className="w-4 h-4 text-gray-500" />
              <h2 className="text-sm font-bold uppercase tracking-wider">
                User Slack Mappings
              </h2>
            </div>
            <p className="text-[11px] text-gray-400 mt-1">
              Map do.it users to Slack user IDs for direct message notifications
            </p>
          </div>

          {/* Existing Mappings */}
          <div className="divide-y divide-black/5">
            {mappings.map((m) => (
              <div
                key={m.user_id}
                className="flex items-center justify-between px-5 py-3"
                data-testid={`mapping-${m.user_id}`}
              >
                <div className="flex items-center gap-3">
                  <div className="w-7 h-7 rounded-full bg-black/10 flex items-center justify-center text-xs font-bold text-gray-600">
                    {m.user_name.charAt(0).toUpperCase()}
                  </div>
                  <div>
                    <p className="text-sm font-medium">{m.user_name}</p>
                    <p className="text-[11px] text-gray-400 font-mono">{m.slack_user_id}</p>
                  </div>
                </div>
                <button
                  onClick={() => deleteMapping(m.user_id)}
                  className="p-1.5 text-gray-400 hover:text-red-500 hover:bg-red-50 rounded-sm transition-colors"
                  data-testid={`delete-mapping-${m.user_id}`}
                >
                  <Trash2 className="w-3.5 h-3.5" />
                </button>
              </div>
            ))}
          </div>

          {/* Add New Mapping */}
          <div className="p-5 border-t border-black/10 bg-gray-50/30">
            <p className="text-xs font-semibold text-gray-600 mb-3">Add Mapping</p>
            <div className="flex items-end gap-3">
              <div className="flex-1">
                <label className="text-[10px] uppercase tracking-wider text-gray-400 mb-1 block">
                  User
                </label>
                <Select
                  value={newMappingUserId || "_none"}
                  onValueChange={(v) => setNewMappingUserId(v === "_none" ? "" : v)}
                >
                  <SelectTrigger
                    className="h-9 text-sm rounded-sm border-black/15"
                    data-testid="mapping-user-select"
                  >
                    <SelectValue placeholder="Select user" />
                  </SelectTrigger>
                  <SelectContent className="rounded-sm">
                    <SelectItem value="_none" className="text-sm">
                      Select user...
                    </SelectItem>
                    {unmappedUsers.map((u) => (
                      <SelectItem key={u.user_id} value={u.user_id} className="text-sm">
                        {u.name} ({u.email})
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
              <div className="flex-1">
                <label className="text-[10px] uppercase tracking-wider text-gray-400 mb-1 block">
                  Slack User ID
                </label>
                <Input
                  value={newMappingSlackId}
                  onChange={(e) => setNewMappingSlackId(e.target.value)}
                  placeholder="U0123456789"
                  className="h-9 text-sm rounded-sm border-black/15 font-mono"
                  data-testid="mapping-slack-id-input"
                />
              </div>
              <button
                onClick={addMapping}
                disabled={!newMappingUserId || !newMappingSlackId.trim()}
                className="h-9 px-4 bg-black text-white text-sm font-semibold rounded-sm hover:bg-black/90 disabled:opacity-40 transition-colors flex-shrink-0"
                data-testid="add-mapping-btn"
              >
                Add
              </button>
            </div>
            <p className="text-[10px] text-gray-400 mt-2">
              Find Slack User IDs: Open Slack &rarr; Click user profile &rarr; More &rarr; Copy member ID
            </p>
          </div>
        </section>

        {/* Notification Reference */}
        <section className="mt-6 border border-black/10 rounded-sm" data-testid="notification-reference">
          <div className="p-5 border-b border-black/10 bg-gray-50/50">
            <h2 className="text-sm font-bold uppercase tracking-wider">
              Notification Types
            </h2>
          </div>
          <div className="p-5">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              {[
                { label: "Status Changes", desc: "When an issue's status is updated" },
                { label: "Assignee Changes", desc: "When an issue is assigned or reassigned" },
                { label: "@Mentions", desc: "When a user is mentioned in a comment" },
                { label: "Due Date Reminders", desc: "1 day before an issue's due date" },
              ].map((n) => (
                <div
                  key={n.label}
                  className="p-3 border border-black/8 rounded-sm"
                >
                  <p className="text-sm font-semibold">{n.label}</p>
                  <p className="text-[11px] text-gray-500 mt-0.5">{n.desc}</p>
                </div>
              ))}
            </div>
          </div>
        </section>
      </div>
    </AppLayout>
  );
}
