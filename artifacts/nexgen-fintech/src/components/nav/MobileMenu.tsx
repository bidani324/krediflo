import { Link, useLocation } from "wouter";
import { ChevronRight, LogOut, User } from "lucide-react";
import { useAuth } from "@/contexts/AuthContext";
import { NAV_PRODUCTS, isAdminArea } from "./nav-data";
import { ThemeMenu } from "./ThemeMenu";

export function MobileMenu({ close }: { close: () => void }) {
  const [location, navigate] = useLocation();
  const { user, admin, logoutUser, logoutAdmin } = useAuth();

  const links = [
    {
      href: "/lending-partners",
      label: "Lending Partners & Rates",
      active: location === "/lending-partners",
      show: true,
    },
    {
      href: "/guides",
      label: "Guides & FAQs",
      active: location.startsWith("/guides"),
      show: true,
    },
    {
      href: "/apply",
      label: "Apply Now",
      active: location === "/apply",
      show: true,
    },
    {
      href: "/dashboard",
      label: "My Dashboard",
      active: location.startsWith("/dashboard"),
      show: true,
    },
    {
      href: "/admin/login",
      label: "Admin Sign In",
      active: location === "/admin/login",
      show: !admin,
    },
    {
      href: "/admin/password",
      label: "Change Admin Password",
      active: location === "/admin/password",
      show: !!admin,
    },
    {
      href: "/profile/detail-sheet",
      label: "My Detail Sheet",
      active: location === "/profile/detail-sheet",
      show: !!user,
    },
    {
      href: "/admin",
      label: "Admin Portal",
      active: isAdminArea(location) && location !== "/admin/password",
      show: !!admin,
    },
    {
      href: "/admin/development",
      label: "Development",
      active: location.startsWith("/admin/development"),
      show: !!admin,
    },
  ].filter((l) => l.show);

  return (
    <>
      <div
        className="fixed inset-0 z-30 lg:hidden"
        onClick={close}
        aria-hidden="true"
      />
      <div className="kf-sheet lg:hidden" id="kf-mobile-menu">
        <nav aria-label="Menu">
          <div className="kf-sheet-products">
            {NAV_PRODUCTS.map((p) => (
              <Link
                key={p.href}
                href={p.href}
                onClick={close}
                data-testid={`menu-product-${p.href.slice(1)}`}
              >
                <span className="kf-menu-door">
                  <img src={p.image} alt="" />
                </span>
                <span>
                  {p.label}
                  <small>{p.sub}</small>
                </span>
              </Link>
            ))}
          </div>
          <div className="kf-sheet-links">
            {links.map((l) => (
              <Link
                key={l.href}
                href={l.href}
                onClick={close}
                className={l.active ? "is-active" : ""}
                aria-current={l.active ? "page" : undefined}
                data-testid={`menu-link-${l.href.slice(1).replace(/\//g, "-")}`}
              >
                {l.label} <ChevronRight aria-hidden="true" />
              </Link>
            ))}
          </div>
        </nav>
        <div className="kf-sheet-foot">
          <ThemeMenu align="start" id="mobile" />
          {admin ? (
            <>
              <div className="kf-sheet-who">
                <p className="font-semibold">{admin.name}</p>
                <p className="text-muted-foreground">{admin.email}</p>
              </div>
              <button
                type="button"
                className="kf-headbtn is-line"
                onClick={() => {
                  logoutAdmin();
                  navigate("/");
                  close();
                }}
                data-testid="button-mobile-admin-signout"
              >
                <LogOut /> Sign Out
              </button>
            </>
          ) : user ? (
            <>
              <div className="kf-sheet-who">
                <p className="font-semibold">
                  {user.firstName} {user.lastName}
                </p>
                <p className="text-muted-foreground">{user.mobile}</p>
              </div>
              <button
                type="button"
                className="kf-headbtn is-line"
                onClick={() => {
                  logoutUser();
                  navigate("/");
                  close();
                }}
                data-testid="button-mobile-signout"
              >
                <LogOut /> Sign Out
              </button>
            </>
          ) : (
            <button
              type="button"
              className="kf-headbtn is-solid flex-1"
              onClick={() => {
                navigate("/login");
                close();
              }}
              data-testid="button-mobile-login"
            >
              <User /> Sign In
            </button>
          )}
        </div>
      </div>
    </>
  );
}
