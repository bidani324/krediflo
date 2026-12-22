import { useMemo, useState } from "react";
import { Link } from "wouter";
import { motion } from "framer-motion";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import {
  ArrowLeft,
  Code2,
  KeyRound,
  Save,
  RotateCcw,
  Trash2,
  Plus,
  Eye,
  EyeOff,
  CheckCircle2,
  AlertTriangle,
  Loader2,
  PlugZap,
  ShieldAlert,
  Search,
} from "lucide-react";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Badge } from "@/components/ui/badge";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Tabs, TabsList, TabsTrigger } from "@/components/ui/tabs";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Skeleton } from "@/components/ui/skeleton";
import { useToast } from "@/hooks/use-toast";

const BASE = import.meta.env.BASE_URL.replace(/\/$/, "");

type ApiProvider = "surepass" | "finpass" | "comm_cibil" | "custom";
type ApiAuthType = "bearer" | "header_key_secret" | "x_api_key" | "none";
type ApiHttpMethod = "GET" | "POST" | "PUT" | "PATCH" | "DELETE";

interface ApiConfigView {
  key: string;
  provider: ApiProvider;
  label: string;
  description: string | null;
  method: ApiHttpMethod;
  endpointUrl: string;
  defaultUrl: string | null;
  authType: ApiAuthType;
  isBuiltIn: boolean;
  isOverridden: boolean;
  hasApiKey: boolean;
  maskedApiKey: string | null;
  apiKeySource: "database" | "env" | "none";
  hasApiSecret: boolean;
  maskedApiSecret: string | null;
  apiSecretSource: "database" | "env" | "none";
  envKeyName: string | null;
  envSecretName: string | null;
  decryptionWarning: boolean;
  updatedAt: string | null;
}

interface ConfigsResponse {
  configs: ApiConfigView[];
  persistentEncryptionKey: boolean;
}

interface TestResult {
  ok: boolean;
  status?: number;
  latencyMs?: number;
  configured?: boolean;
  error?: string;
}

const PROVIDER_META: Record<ApiProvider, { label: string; color: string }> = {
  surepass: { label: "Surepass KYC", color: "bg-blue-100 text-blue-700 dark:bg-blue-900/30 dark:text-blue-300" },
  finpass: { label: "FINpass AA", color: "bg-cyan-100 text-cyan-700 dark:bg-cyan-900/30 dark:text-cyan-300" },
  comm_cibil: { label: "Commercial CIBIL", color: "bg-purple-100 text-purple-700 dark:bg-purple-900/30 dark:text-purple-300" },
  custom: { label: "Custom", color: "bg-slate-100 text-slate-700 dark:bg-slate-800 dark:text-slate-300" },
};

const METHOD_COLORS: Record<ApiHttpMethod, string> = {
  GET: "bg-emerald-100 text-emerald-700 dark:bg-emerald-900/30 dark:text-emerald-300",
  POST: "bg-sky-100 text-sky-700 dark:bg-sky-900/30 dark:text-sky-300",
  PUT: "bg-amber-100 text-amber-700 dark:bg-amber-900/30 dark:text-amber-300",
  PATCH: "bg-orange-100 text-orange-700 dark:bg-orange-900/30 dark:text-orange-300",
  DELETE: "bg-red-100 text-red-700 dark:bg-red-900/30 dark:text-red-300",
};

const AUTH_LABELS: Record<ApiAuthType, string> = {
  bearer: "Bearer Token",
  header_key_secret: "x-api-key + x-api-secret",
  x_api_key: "x-api-key Header",
  none: "No Auth",
};

function SourceBadge({ source, masked }: { source: "database" | "env" | "none"; masked: string | null }) {
  if (source === "database") {
    return (
      <Badge variant="outline" className="text-[11px] border-emerald-300 text-emerald-700 dark:text-emerald-300 gap-1">
        <KeyRound className="w-3 h-3" /> DB ({masked ?? "saved"})
      </Badge>
    );
  }
  if (source === "env") {
    return (
      <Badge variant="outline" className="text-[11px] border-blue-300 text-blue-700 dark:text-blue-300 gap-1">
        <KeyRound className="w-3 h-3" /> Env ({masked ?? "set"})
      </Badge>
    );
  }
  return (
    <Badge variant="outline" className="text-[11px] border-amber-300 text-amber-700 dark:text-amber-300 gap-1">
      <AlertTriangle className="w-3 h-3" /> Missing
    </Badge>
  );
}

function EndpointCard({
  config,
  onUpdated,
}: {
  config: ApiConfigView;
  onUpdated: (configs: ApiConfigView[]) => void;
}) {
  const { toast } = useToast();
  const [endpointUrl, setEndpointUrl] = useState(config.endpointUrl);
  const [method, setMethod] = useState<ApiHttpMethod>(config.method);
  const [authType, setAuthType] = useState<ApiAuthType>(config.authType);
  const [description, setDescription] = useState(config.description ?? "");
  const [apiKey, setApiKey] = useState("");
  const [apiSecret, setApiSecret] = useState("");
  const [showKey, setShowKey] = useState(false);
  const [showSecret, setShowSecret] = useState(false);
  const [saving, setSaving] = useState(false);
  const [testing, setTesting] = useState(false);
  const [resetting, setResetting] = useState(false);
  const [deleting, setDeleting] = useState(false);
  const [testResult, setTestResult] = useState<TestResult | null>(null);

  const dirty =
    endpointUrl !== config.endpointUrl ||
    method !== config.method ||
    authType !== config.authType ||
    description !== (config.description ?? "") ||
    apiKey.trim().length > 0 ||
    apiSecret.trim().length > 0;

  async function save(extra?: { clearApiKey?: boolean; clearApiSecret?: boolean }) {
    setSaving(true);
    try {
      const resp = await fetch(`${BASE}/api/admin/development/configs/${encodeURIComponent(config.key)}`, {
        method: "PUT",
        credentials: "include",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          endpointUrl: endpointUrl.trim(),
          method,
          authType,
          description: description.trim(),
          ...(apiKey.trim() ? { apiKey: apiKey.trim() } : {}),
          ...(apiSecret.trim() ? { apiSecret: apiSecret.trim() } : {}),
          ...extra,
        }),
      });
      const data = await resp.json();
      if (!resp.ok || !data?.ok) {
        toast({ title: "Save failed", description: data?.error ?? "Could not update endpoint.", variant: "destructive" });
        return;
      }
      setApiKey("");
      setApiSecret("");
      setShowKey(false);
      setShowSecret(false);
      onUpdated(data.configs);
      toast({ title: "Endpoint saved", description: `${config.label} updated and active immediately.` });
    } catch {
      toast({ title: "Network error", description: "Failed to save endpoint.", variant: "destructive" });
    } finally {
      setSaving(false);
    }
  }

  async function handleTest() {
    setTesting(true);
    setTestResult(null);
    try {
      const resp = await fetch(`${BASE}/api/admin/development/configs/${encodeURIComponent(config.key)}/test`, {
        method: "POST",
        credentials: "include",
      });
      const data = (await resp.json()) as TestResult;
      setTestResult(data);
    } catch (e: unknown) {
      setTestResult({ ok: false, error: e instanceof Error ? e.message : "Network error" });
    } finally {
      setTesting(false);
    }
  }

  async function handleReset() {
    setResetting(true);
    try {
      const resp = await fetch(`${BASE}/api/admin/development/configs/${encodeURIComponent(config.key)}/reset`, {
        method: "POST",
        credentials: "include",
      });
      const data = await resp.json();
      if (!resp.ok || !data?.ok) {
        toast({ title: "Reset failed", description: data?.error ?? "Could not reset endpoint.", variant: "destructive" });
        return;
      }
      const next = (data.configs as ApiConfigView[]).find((c) => c.key === config.key);
      if (next) {
        setEndpointUrl(next.endpointUrl);
        setMethod(next.method);
        setAuthType(next.authType);
        setDescription(next.description ?? "");
      }
      setApiKey("");
      setApiSecret("");
      setTestResult(null);
      onUpdated(data.configs);
      toast({ title: "Reset to default", description: `${config.label} reverted to built-in configuration.` });
    } catch {
      toast({ title: "Network error", variant: "destructive" });
    } finally {
      setResetting(false);
    }
  }

  async function handleDelete() {
    setDeleting(true);
    try {
      const resp = await fetch(`${BASE}/api/admin/development/configs/${encodeURIComponent(config.key)}`, {
        method: "DELETE",
        credentials: "include",
      });
      const data = await resp.json();
      if (!resp.ok || !data?.ok) {
        toast({ title: "Delete failed", description: data?.error ?? "Could not delete endpoint.", variant: "destructive" });
        return;
      }
      onUpdated(data.configs);
      toast({ title: "Custom endpoint removed", description: `${config.label} deleted.` });
    } catch {
      toast({ title: "Network error", variant: "destructive" });
    } finally {
      setDeleting(false);
    }
  }

  const providerMeta = PROVIDER_META[config.provider] ?? PROVIDER_META.custom;

  return (
    <Card className="border border-border" data-testid={`card-api-config-${config.key}`}>
      <CardHeader className="pb-3">
        <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-2">
          <div className="space-y-1 min-w-0">
            <div className="flex items-center gap-2 flex-wrap">
              <Badge className={`${METHOD_COLORS[method]} border-0 font-mono text-[11px]`}>
                {method}
              </Badge>
              <CardTitle className="text-base">{config.label}</CardTitle>
              <Badge variant="secondary" className={`${providerMeta.color} border-0 text-[11px]`}>
                {providerMeta.label}
              </Badge>
              {config.isOverridden && config.isBuiltIn && (
                <Badge variant="outline" className="text-[11px] border-cyan-300 text-cyan-700 dark:text-cyan-300">
                  Overridden
                </Badge>
              )}
              {!config.isBuiltIn && (
                <Badge variant="outline" className="text-[11px]">Custom</Badge>
              )}
            </div>
            <p className="text-xs font-mono text-muted-foreground">{config.key}</p>
          </div>

          <div className="flex items-center gap-2 flex-wrap shrink-0">
            {authType !== "none" && (
              <SourceBadge source={config.apiKeySource} masked={config.maskedApiKey} />
            )}
            {authType === "header_key_secret" && (
              <Badge variant="outline" className="text-[11px] gap-1">
                Secret: {config.apiSecretSource === "database" ? `DB (${config.maskedApiSecret})` : config.apiSecretSource === "env" ? `Env (${config.maskedApiSecret})` : "Missing"}
              </Badge>
            )}
          </div>
        </div>

        {config.decryptionWarning && (
          <div className="mt-2 rounded-md border border-amber-300 bg-amber-50 dark:bg-amber-900/15 dark:border-amber-800 px-3 py-2 text-xs text-amber-800 dark:text-amber-300 flex items-center gap-2">
            <AlertTriangle className="w-3.5 h-3.5 shrink-0" />
            Stored key could not be decrypted (encryption key changed). Re-enter and save the API key.
          </div>
        )}
      </CardHeader>

      <CardContent className="space-y-4">
        <div className="grid grid-cols-1 md:grid-cols-12 gap-3">
          <div className="md:col-span-7 space-y-1.5">
            <Label htmlFor={`url-${config.key}`} className="text-xs">Endpoint URL (HTTPS)</Label>
            <Input
              id={`url-${config.key}`}
              value={endpointUrl}
              onChange={(e) => setEndpointUrl(e.target.value)}
              placeholder="https://api.example.com/v1/endpoint"
              className="font-mono text-xs"
            />
          </div>
          <div className="md:col-span-2 space-y-1.5">
            <Label htmlFor={`method-${config.key}`} className="text-xs">Method</Label>
            <Select value={method} onValueChange={(v) => setMethod(v as ApiHttpMethod)}>
              <SelectTrigger id={`method-${config.key}`} className="text-xs font-mono">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                {(["GET", "POST", "PUT", "PATCH", "DELETE"] as const).map((m) => (
                  <SelectItem key={m} value={m} className="font-mono text-xs">{m}</SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
          <div className="md:col-span-3 space-y-1.5">
            <Label htmlFor={`auth-${config.key}`} className="text-xs">Auth Type</Label>
            <Select value={authType} onValueChange={(v) => setAuthType(v as ApiAuthType)}>
              <SelectTrigger id={`auth-${config.key}`} className="text-xs">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                {(Object.keys(AUTH_LABELS) as ApiAuthType[]).map((a) => (
                  <SelectItem key={a} value={a} className="text-xs">{AUTH_LABELS[a]}</SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
        </div>

        <div className="space-y-1.5">
          <Label htmlFor={`desc-${config.key}`} className="text-xs">Notes / Description</Label>
          <Input
            id={`desc-${config.key}`}
            value={description}
            onChange={(e) => setDescription(e.target.value)}
            placeholder="Optional description of what this endpoint does"
            className="text-xs"
          />
        </div>

        {authType !== "none" && (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-3 pt-1">
            <div className="space-y-1.5">
              <div className="flex items-center justify-between gap-2">
                <Label htmlFor={`key-${config.key}`} className="text-xs">
                  {authType === "bearer" ? "Bearer Token / API Key" : "API Key (x-api-key)"}
                </Label>
                {config.apiKeySource === "database" && (
                  <button
                    type="button"
                    className="text-[11px] text-red-500 hover:underline disabled:opacity-50"
                    disabled={saving}
                    onClick={() => save({ clearApiKey: true })}
                  >
                    Clear DB key
                  </button>
                )}
              </div>
              <div className="relative">
                <Input
                  id={`key-${config.key}`}
                  type={showKey ? "text" : "password"}
                  value={apiKey}
                  onChange={(e) => setApiKey(e.target.value)}
                  placeholder={
                    config.hasApiKey
                      ? `Leave blank to keep ${config.maskedApiKey} (${config.apiKeySource})`
                      : config.envKeyName
                        ? `Enter key (fallback env: ${config.envKeyName})`
                        : "Enter API key"
                  }
                  className="font-mono text-xs pr-9"
                  autoComplete="off"
                />
                <button
                  type="button"
                  className="absolute right-2.5 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground"
                  onClick={() => setShowKey((v) => !v)}
                  aria-label={showKey ? "Hide API key" : "Show API key"}
                >
                  {showKey ? <EyeOff className="w-3.5 h-3.5" /> : <Eye className="w-3.5 h-3.5" />}
                </button>
              </div>
            </div>

            {authType === "header_key_secret" && (
              <div className="space-y-1.5">
                <div className="flex items-center justify-between gap-2">
                  <Label htmlFor={`secret-${config.key}`} className="text-xs">API Secret (x-api-secret)</Label>
                  {config.apiSecretSource === "database" && (
                    <button
                      type="button"
                      className="text-[11px] text-red-500 hover:underline disabled:opacity-50"
                      disabled={saving}
                      onClick={() => save({ clearApiSecret: true })}
                    >
                      Clear DB secret
                    </button>
                  )}
                </div>
                <div className="relative">
                  <Input
                    id={`secret-${config.key}`}
                    type={showSecret ? "text" : "password"}
                    value={apiSecret}
                    onChange={(e) => setApiSecret(e.target.value)}
                    placeholder={
                      config.hasApiSecret
                        ? `Leave blank to keep ${config.maskedApiSecret} (${config.apiSecretSource})`
                        : config.envSecretName
                          ? `Enter secret (fallback env: ${config.envSecretName})`
                          : "Enter API secret"
                    }
                    className="font-mono text-xs pr-9"
                    autoComplete="off"
                  />
                  <button
                    type="button"
                    className="absolute right-2.5 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground"
                    onClick={() => setShowSecret((v) => !v)}
                    aria-label={showSecret ? "Hide API secret" : "Show API secret"}
                  >
                    {showSecret ? <EyeOff className="w-3.5 h-3.5" /> : <Eye className="w-3.5 h-3.5" />}
                  </button>
                </div>
              </div>
            )}
          </div>
        )}

        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pt-2 border-t border-border/60">
          <div className="text-xs text-muted-foreground min-h-[20px]">
            {testResult ? (
              <span className={`inline-flex items-center gap-1.5 ${testResult.ok ? "text-emerald-600 dark:text-emerald-400" : "text-red-500"}`}>
                {testResult.ok ? <CheckCircle2 className="w-3.5 h-3.5" /> : <AlertTriangle className="w-3.5 h-3.5" />}
                {testResult.ok
                  ? `Reachable · HTTP ${testResult.status} · ${testResult.latencyMs}ms`
                  : `Unreachable · ${testResult.error ?? "failed"}`}
              </span>
            ) : config.defaultUrl && config.endpointUrl !== config.defaultUrl ? (
              <span className="font-mono truncate block">Default: {config.defaultUrl}</span>
            ) : config.updatedAt ? (
              <span>Last saved: {new Date(config.updatedAt).toLocaleString("en-IN")}</span>
            ) : (
              <span>Using built-in default endpoint</span>
            )}
          </div>

          <div className="flex items-center gap-2 flex-wrap justify-end">
            <Button variant="outline" size="sm" onClick={handleTest} disabled={testing} data-testid={`button-test-${config.key}`}>
              {testing ? <Loader2 className="w-3.5 h-3.5 mr-1.5 animate-spin" /> : <PlugZap className="w-3.5 h-3.5 mr-1.5" />}
              Test
            </Button>
            {config.isBuiltIn ? (
              <Button
                variant="outline"
                size="sm"
                onClick={handleReset}
                disabled={resetting || !config.isOverridden}
                data-testid={`button-reset-${config.key}`}
              >
                {resetting ? <Loader2 className="w-3.5 h-3.5 mr-1.5 animate-spin" /> : <RotateCcw className="w-3.5 h-3.5 mr-1.5" />}
                Reset
              </Button>
            ) : (
              <Button
                variant="outline"
                size="sm"
                className="text-red-600 border-red-200 hover:bg-red-50 dark:border-red-900/50 dark:hover:bg-red-900/20"
                onClick={handleDelete}
                disabled={deleting}
                data-testid={`button-delete-${config.key}`}
              >
                {deleting ? <Loader2 className="w-3.5 h-3.5 mr-1.5 animate-spin" /> : <Trash2 className="w-3.5 h-3.5 mr-1.5" />}
                Delete
              </Button>
            )}
            <Button
              size="sm"
              className="bg-cyan-600 hover:bg-cyan-700 text-white"
              onClick={() => save()}
              disabled={saving || !dirty}
              data-testid={`button-save-${config.key}`}
            >
              {saving ? <Loader2 className="w-3.5 h-3.5 mr-1.5 animate-spin" /> : <Save className="w-3.5 h-3.5 mr-1.5" />}
              Save Changes
            </Button>
          </div>
        </div>
      </CardContent>
    </Card>
  );
}

export default function AdminDevelopment() {
  const { toast } = useToast();
  const queryClient = useQueryClient();
  const [providerFilter, setProviderFilter] = useState<"all" | ApiProvider>("all");
  const [search, setSearch] = useState("");
  const [createOpen, setCreateOpen] = useState(false);
  const [creating, setCreating] = useState(false);
  const [newEndpoint, setNewEndpoint] = useState({
    key: "",
    label: "",
    provider: "custom" as ApiProvider,
    method: "POST" as ApiHttpMethod,
    endpointUrl: "",
    authType: "bearer" as ApiAuthType,
    description: "",
    apiKey: "",
    apiSecret: "",
  });

  const { data, isLoading, isError } = useQuery<ConfigsResponse>({
    queryKey: ["admin-development-configs"],
    queryFn: async () => {
      const resp = await fetch(`${BASE}/api/admin/development/configs`, { credentials: "include" });
      if (!resp.ok) throw new Error("Failed to load API configurations");
      return resp.json();
    },
  });

  const configs = data?.configs ?? [];
  const persistentEncryptionKey = data?.persistentEncryptionKey ?? true;

  function setConfigs(next: ApiConfigView[]) {
    queryClient.setQueryData<ConfigsResponse>(["admin-development-configs"], (prev) => ({
      configs: next,
      persistentEncryptionKey: prev?.persistentEncryptionKey ?? true,
    }));
  }

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return configs.filter((c) => {
      if (providerFilter !== "all" && c.provider !== providerFilter) return false;
      if (!q) return true;
      return (
        c.label.toLowerCase().includes(q) ||
        c.key.toLowerCase().includes(q) ||
        c.endpointUrl.toLowerCase().includes(q)
      );
    });
  }, [configs, providerFilter, search]);

  const stats = useMemo(() => ({
    total: configs.length,
    overridden: configs.filter((c) => c.isBuiltIn && c.isOverridden).length,
    dbKeys: configs.filter((c) => c.apiKeySource === "database").length,
    missingKeys: configs.filter((c) => c.authType !== "none" && !c.hasApiKey).length,
  }), [configs]);

  async function handleCreate(e: React.FormEvent) {
    e.preventDefault();
    setCreating(true);
    try {
      const resp = await fetch(`${BASE}/api/admin/development/configs`, {
        method: "POST",
        credentials: "include",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          key: newEndpoint.key.trim().toLowerCase(),
          label: newEndpoint.label.trim(),
          provider: newEndpoint.provider,
          method: newEndpoint.method,
          endpointUrl: newEndpoint.endpointUrl.trim(),
          authType: newEndpoint.authType,
          description: newEndpoint.description.trim() || undefined,
          apiKey: newEndpoint.apiKey.trim() || undefined,
          apiSecret: newEndpoint.apiSecret.trim() || undefined,
        }),
      });
      const result = await resp.json();
      if (!resp.ok || !result?.ok) {
        toast({ title: "Create failed", description: result?.error ?? "Check the fields and try again.", variant: "destructive" });
        return;
      }
      setConfigs(result.configs);
      setCreateOpen(false);
      setNewEndpoint({
        key: "",
        label: "",
        provider: "custom",
        method: "POST",
        endpointUrl: "",
        authType: "bearer",
        description: "",
        apiKey: "",
        apiSecret: "",
      });
      toast({ title: "Custom endpoint added", description: "Your endpoint and encrypted key are saved." });
    } catch {
      toast({ title: "Network error", variant: "destructive" });
    } finally {
      setCreating(false);
    }
  }

  return (
    <div className="container mx-auto px-4 py-10 max-w-6xl">
      <motion.div initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.35 }}>
        <Link href="/admin">
          <Button variant="ghost" size="sm" className="mb-4 -ml-2 text-muted-foreground">
            <ArrowLeft className="w-4 h-4 mr-1" /> Back to Admin Dashboard
          </Button>
        </Link>

        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 mb-6">
          <div className="flex items-center gap-3">
            <div className="p-2.5 bg-cyan-100 dark:bg-cyan-900/30 rounded-lg">
              <Code2 className="w-5 h-5 text-cyan-600 dark:text-cyan-400" />
            </div>
            <div>
              <h1 className="text-2xl font-bold text-slate-900 dark:text-white">Development & API Config</h1>
              <p className="text-sm text-muted-foreground">
                Edit all external API endpoints and manage encrypted API keys without changing code
              </p>
            </div>
          </div>

          <Button className="bg-cyan-600 hover:bg-cyan-700 text-white" onClick={() => setCreateOpen(true)} data-testid="button-add-endpoint">
            <Plus className="w-4 h-4 mr-2" /> Add Endpoint
          </Button>
        </div>

        {!persistentEncryptionKey && (
          <div className="mb-6 rounded-lg border border-amber-300 bg-amber-50 dark:bg-amber-900/15 dark:border-amber-800 p-4 flex items-start gap-3 text-sm text-amber-800 dark:text-amber-300">
            <ShieldAlert className="w-5 h-5 shrink-0 mt-0.5" />
            <div>
              <p className="font-semibold">Ephemeral encryption key active (local dev)</p>
              <p className="text-xs mt-0.5">
                Set <code className="font-mono">API_CONFIG_ENCRYPTION_KEY</code> or <code className="font-mono">SESSION_SECRET</code> so API keys saved in PostgreSQL remain decryptable across server restarts.
              </p>
            </div>
          </div>
        )}

        {/* Summary KPIs */}
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 mb-6">
          {[
            { label: "Total Endpoints", value: stats.total, color: "text-foreground" },
            { label: "Custom Overrides", value: stats.overridden, color: "text-cyan-600 dark:text-cyan-400" },
            { label: "Keys Saved in DB", value: stats.dbKeys, color: "text-emerald-600 dark:text-emerald-400" },
            { label: "Missing Keys", value: stats.missingKeys, color: stats.missingKeys > 0 ? "text-amber-600 dark:text-amber-400" : "text-foreground" },
          ].map((item) => (
            <Card key={item.label} className="border border-border">
              <CardContent className="py-4">
                <p className="text-xs text-muted-foreground">{item.label}</p>
                <p className={`text-2xl font-bold mt-1 ${item.color}`}>{item.value}</p>
              </CardContent>
            </Card>
          ))}
        </div>

        {/* Filters */}
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-3 mb-6">
          <Tabs value={providerFilter} onValueChange={(v) => setProviderFilter(v as "all" | ApiProvider)}>
            <TabsList className="flex-wrap h-auto">
              <TabsTrigger value="all">All</TabsTrigger>
              <TabsTrigger value="surepass">Surepass KYC</TabsTrigger>
              <TabsTrigger value="finpass">FINpass AA</TabsTrigger>
              <TabsTrigger value="comm_cibil">Commercial CIBIL</TabsTrigger>
              <TabsTrigger value="custom">Custom</TabsTrigger>
            </TabsList>
          </Tabs>

          <div className="relative w-full md:w-72">
            <Search className="w-4 h-4 text-muted-foreground absolute left-3 top-1/2 -translate-y-1/2" />
            <Input
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search endpoint, key, or URL..."
              className="pl-9 text-sm"
            />
          </div>
        </div>

        {/* List */}
        {isLoading ? (
          <div className="space-y-4">
            <Skeleton className="h-44 w-full" />
            <Skeleton className="h-44 w-full" />
          </div>
        ) : isError ? (
          <Card className="border border-red-200 dark:border-red-900">
            <CardHeader>
              <CardTitle className="text-base text-red-600 dark:text-red-400">Could not load API configurations</CardTitle>
              <CardDescription>Ensure the API server is running and you are signed in as an administrator.</CardDescription>
            </CardHeader>
          </Card>
        ) : filtered.length === 0 ? (
          <Card className="border border-dashed border-border">
            <CardContent className="py-12 text-center text-sm text-muted-foreground">
              No endpoints match your filter.
            </CardContent>
          </Card>
        ) : (
          <div className="space-y-4">
            {filtered.map((cfg) => (
              <EndpointCard
                key={`${cfg.key}-${cfg.updatedAt ?? "default"}`}
                config={cfg}
                onUpdated={setConfigs}
              />
            ))}
          </div>
        )}

        {/* Add Custom Endpoint Dialog */}
        <Dialog open={createOpen} onOpenChange={setCreateOpen}>
          <DialogContent className="max-w-lg">
            <DialogHeader>
              <DialogTitle>Add Custom API Endpoint</DialogTitle>
              <DialogDescription>
                Store a new HTTPS endpoint and encrypted API key/secret for future integrations.
              </DialogDescription>
            </DialogHeader>
            <form onSubmit={handleCreate} className="space-y-3">
              <div className="grid grid-cols-2 gap-3">
                <div className="space-y-1.5">
                  <Label htmlFor="new-key" className="text-xs">Unique Key</Label>
                  <Input
                    id="new-key"
                    placeholder="gst_verify"
                    value={newEndpoint.key}
                    onChange={(e) => setNewEndpoint((p) => ({ ...p, key: e.target.value.toLowerCase().replace(/[^a-z0-9_-]/g, "") }))}
                    className="font-mono text-xs"
                    required
                  />
                </div>
                <div className="space-y-1.5">
                  <Label htmlFor="new-label" className="text-xs">Display Label</Label>
                  <Input
                    id="new-label"
                    placeholder="GST Verification"
                    value={newEndpoint.label}
                    onChange={(e) => setNewEndpoint((p) => ({ ...p, label: e.target.value }))}
                    required
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div className="space-y-1.5">
                  <Label className="text-xs">Method</Label>
                  <Select value={newEndpoint.method} onValueChange={(v) => setNewEndpoint((p) => ({ ...p, method: v as ApiHttpMethod }))}>
                    <SelectTrigger className="font-mono text-xs"><SelectValue /></SelectTrigger>
                    <SelectContent>
                      {(["GET", "POST", "PUT", "PATCH", "DELETE"] as const).map((m) => (
                        <SelectItem key={m} value={m} className="font-mono text-xs">{m}</SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>
                <div className="space-y-1.5">
                  <Label className="text-xs">Auth Type</Label>
                  <Select value={newEndpoint.authType} onValueChange={(v) => setNewEndpoint((p) => ({ ...p, authType: v as ApiAuthType }))}>
                    <SelectTrigger className="text-xs"><SelectValue /></SelectTrigger>
                    <SelectContent>
                      {(Object.keys(AUTH_LABELS) as ApiAuthType[]).map((a) => (
                        <SelectItem key={a} value={a} className="text-xs">{AUTH_LABELS[a]}</SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>
              </div>

              <div className="space-y-1.5">
                <Label htmlFor="new-url" className="text-xs">Endpoint URL (HTTPS)</Label>
                <Input
                  id="new-url"
                  type="url"
                  placeholder="https://api.vendor.com/v1/verify"
                  value={newEndpoint.endpointUrl}
                  onChange={(e) => setNewEndpoint((p) => ({ ...p, endpointUrl: e.target.value }))}
                  className="font-mono text-xs"
                  required
                />
              </div>

              <div className="space-y-1.5">
                <Label htmlFor="new-desc" className="text-xs">Description (optional)</Label>
                <Input
                  id="new-desc"
                  placeholder="What this API endpoint is used for"
                  value={newEndpoint.description}
                  onChange={(e) => setNewEndpoint((p) => ({ ...p, description: e.target.value }))}
                />
              </div>

              {newEndpoint.authType !== "none" && (
                <div className="space-y-1.5">
                  <Label htmlFor="new-api-key" className="text-xs">API Key / Token (encrypted at rest)</Label>
                  <Input
                    id="new-api-key"
                    type="password"
                    value={newEndpoint.apiKey}
                    onChange={(e) => setNewEndpoint((p) => ({ ...p, apiKey: e.target.value }))}
                    className="font-mono text-xs"
                    autoComplete="off"
                  />
                </div>
              )}

              {newEndpoint.authType === "header_key_secret" && (
                <div className="space-y-1.5">
                  <Label htmlFor="new-api-secret" className="text-xs">API Secret (encrypted at rest)</Label>
                  <Input
                    id="new-api-secret"
                    type="password"
                    value={newEndpoint.apiSecret}
                    onChange={(e) => setNewEndpoint((p) => ({ ...p, apiSecret: e.target.value }))}
                    className="font-mono text-xs"
                    autoComplete="off"
                  />
                </div>
              )}

              <DialogFooter className="pt-2">
                <Button type="button" variant="outline" onClick={() => setCreateOpen(false)}>Cancel</Button>
                <Button type="submit" className="bg-cyan-600 hover:bg-cyan-700 text-white" disabled={creating}>
                  {creating && <Loader2 className="w-4 h-4 mr-2 animate-spin" />}
                  Add Endpoint
                </Button>
              </DialogFooter>
            </form>
          </DialogContent>
        </Dialog>
      </motion.div>
    </div>
  );
}
