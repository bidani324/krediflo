import { useState } from "react";
import { useLocation } from "wouter";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";

export default function AdminPassword() {
  const [currentPassword, setCurrent] = useState("");
  const [newPassword, setNew] = useState("");
  const [confirm, setConfirm] = useState("");
  const [saving, setSaving] = useState(false);
  const [, navigate] = useLocation();

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    if (newPassword !== confirm) return void toast.error("The new passwords do not match");
    setSaving(true);
    try {
      const res = await fetch("/api/admin/auth/change-password", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        credentials: "include",
        body: JSON.stringify({ currentPassword, newPassword }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) return void toast.error(data.error ?? "Could not change the password");
      toast.success("Password changed", { description: "Other admin sessions were signed out." });
      navigate("/admin");
    } catch {
      toast.error("Could not change the password");
    } finally {
      setSaving(false);
    }
  }

  const fields = [
    ["current-password", "Current password", currentPassword, setCurrent, "current-password"],
    ["new-password", "New password (at least 12 characters)", newPassword, setNew, "new-password"],
    ["confirm-password", "Confirm new password", confirm, setConfirm, "new-password"],
  ] as const;

  return (
    <div className="container mx-auto max-w-md px-4 py-10">
      <Card>
        <CardHeader>
          <CardTitle>Change admin password</CardTitle>
          <CardDescription>Use a password you do not use anywhere else.</CardDescription>
        </CardHeader>
        <CardContent>
          <form onSubmit={submit} className="space-y-4">
            {fields.map(([id, label, value, set, autoComplete]) => (
              <div key={id} className="space-y-1.5">
                <Label htmlFor={id}>{label}</Label>
                <Input id={id} type="password" required value={value} autoComplete={autoComplete}
                  minLength={id === "current-password" ? undefined : 12}
                  maxLength={id === "current-password" ? 128 : 72}
                  onChange={(e) => set(e.target.value)} />
              </div>
            ))}
            <Button type="submit" className="w-full" disabled={saving}>
              {saving ? "Saving…" : "Change password"}
            </Button>
          </form>
        </CardContent>
      </Card>
    </div>
  );
}
