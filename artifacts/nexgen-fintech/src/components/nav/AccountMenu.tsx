import { useLocation } from "wouter";
import { ChevronDown, LogOut, ShieldCheck, User } from "lucide-react";
import { useAuth } from "@/contexts/AuthContext";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { maskPan } from "@/lib/utils";

export function AccountMenu() {
  const [, navigate] = useLocation();
  const { user, admin, logoutUser, logoutAdmin } = useAuth();

  if (admin) {
    return (
      <DropdownMenu>
        <DropdownMenuTrigger
          className="kf-headbtn is-line"
          data-testid="button-admin-account"
        >
          <ShieldCheck /> <span className="kf-trunc">{admin.name}</span>{" "}
          <ChevronDown />
        </DropdownMenuTrigger>
        <DropdownMenuContent align="end">
          <DropdownMenuItem disabled className="text-sm text-muted-foreground">
            {admin.email}
          </DropdownMenuItem>
          <DropdownMenuSeparator />
          <DropdownMenuItem
            className="min-h-11"
            onClick={() => navigate("/admin/password")}
            data-testid="menu-admin-password"
          >
            Change password
          </DropdownMenuItem>
          <DropdownMenuItem
            className="min-h-11 text-destructive dark:text-red-400"
            onClick={() => {
              logoutAdmin();
              navigate("/");
            }}
            data-testid="menu-admin-signout"
          >
            <LogOut className="mr-2 h-4 w-4" /> Sign Out
          </DropdownMenuItem>
        </DropdownMenuContent>
      </DropdownMenu>
    );
  }

  if (user) {
    return (
      <DropdownMenu>
        <DropdownMenuTrigger
          className="kf-headbtn is-line"
          data-testid="button-user-account"
        >
          <User /> <span className="kf-trunc">{user.firstName}</span>{" "}
          <ChevronDown />
        </DropdownMenuTrigger>
        <DropdownMenuContent align="end">
          <DropdownMenuItem disabled className="text-sm text-muted-foreground">
            {user.mobile}
            {user.pan ? ` · ${maskPan(user.pan)}` : ""}
          </DropdownMenuItem>
          <DropdownMenuSeparator />
          <DropdownMenuItem
            className="min-h-11"
            onClick={() => navigate("/dashboard")}
            data-testid="menu-applications"
          >
            My Applications
          </DropdownMenuItem>
          <DropdownMenuItem
            className="min-h-11"
            onClick={() => navigate("/profile/detail-sheet")}
            data-testid="menu-detail-sheet"
          >
            My Detail Sheet
          </DropdownMenuItem>
          <DropdownMenuSeparator />
          <DropdownMenuItem
            className="min-h-11 text-destructive dark:text-red-400"
            onClick={() => {
              logoutUser();
              navigate("/");
            }}
            data-testid="menu-signout"
          >
            <LogOut className="mr-2 h-4 w-4" /> Sign Out
          </DropdownMenuItem>
        </DropdownMenuContent>
      </DropdownMenu>
    );
  }

  return (
    <>
      <button
        type="button"
        className="kf-headbtn"
        onClick={() => navigate("/admin/login")}
        data-testid="button-admin-login"
      >
        <ShieldCheck /> Admin
      </button>
      <button
        type="button"
        className="kf-headbtn is-solid"
        onClick={() => navigate("/login")}
        data-testid="button-login"
      >
        <User /> Sign In
      </button>
    </>
  );
}
