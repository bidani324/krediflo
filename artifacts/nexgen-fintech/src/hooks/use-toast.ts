/**
 * @fileoverview Sonner-backed compatibility adapter for `useToast()` / `toast()`.
 *
 * All notifications now render through **Sonner** (`@/components/ui/sonner`).
 * Prefer importing `{ toast } from "sonner"` directly in new or updated files.
 */

import * as React from "react";
import { toast as sonnerToast, type ExternalToast } from "sonner";

export interface LegacyToastOptions {
  title?: React.ReactNode;
  description?: React.ReactNode;
  variant?: "default" | "destructive" | "success" | "warning" | "info";
  duration?: number;
  action?: ExternalToast["action"];
}

function toast({
  title,
  description,
  variant = "default",
  duration,
  action,
}: LegacyToastOptions) {
  const heading = title ?? description ?? "";
  const options: ExternalToast = {
    description: title ? description : undefined,
    duration,
    action,
  };

  let id: string | number;
  if (variant === "destructive") {
    id = sonnerToast.error(heading, options);
  } else if (variant === "success") {
    id = sonnerToast.success(heading, options);
  } else if (variant === "warning") {
    id = sonnerToast.warning(heading, options);
  } else if (variant === "info") {
    id = sonnerToast.info(heading, options);
  } else {
    id = sonnerToast(heading, options);
  }

  return {
    id: String(id),
    dismiss: () => sonnerToast.dismiss(id),
    update: (next: LegacyToastOptions) =>
      toast({ ...next, duration: next.duration ?? duration }),
  };
}

function useToast() {
  return {
    toasts: [] as {
      id: string;
      title?: React.ReactNode;
      description?: React.ReactNode;
      action?: React.ReactNode;
      variant?: "default" | "destructive";
      duration?: number;
    }[],
    toast,
    dismiss: (toastId?: string) => sonnerToast.dismiss(toastId),
  };
}

export { useToast, toast };
