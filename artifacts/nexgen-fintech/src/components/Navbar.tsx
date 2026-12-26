import { useEffect, useState } from "react";
import { Link, useLocation } from "wouter";
import { ChevronDown, Menu, X } from "lucide-react";
import { useAuth } from "@/contexts/AuthContext";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { KredifloLogo } from "./nav/KredifloLogo";
import { ThemeMenu } from "./nav/ThemeMenu";
import { AccountMenu } from "./nav/AccountMenu";
import { MobileMenu } from "./nav/MobileMenu";
import { NAV_PRODUCTS, isAdminArea } from "./nav/nav-data";
import "@/styles/nav.css";

export function Navbar() {
  const [location] = useLocation();
  const { admin } = useAuth();
  const [mobileOpen, setMobileOpen] = useState(false);
  const close = () => setMobileOpen(false);

  // The bottom tabs and browser history can also change the route.
  useEffect(() => setMobileOpen(false), [location]);

  useEffect(() => {
    if (!mobileOpen) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") setMobileOpen(false);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [mobileOpen]);

  const links = [
    {
      href: "/lending-partners",
      label: "Partners",
      active: location === "/lending-partners",
    },
    {
      href: "/guides",
      label: "Guides",
      active: location.startsWith("/guides"),
    },
    { href: "/apply", label: "Apply Now", active: location === "/apply" },
    {
      href: "/dashboard",
      label: "My Dashboard",
      active: location.startsWith("/dashboard"),
    },
    ...(admin
      ? [
          { href: "/admin", label: "Admin", active: isAdminArea(location) },
          {
            href: "/admin/development",
            label: "Development",
            active: location.startsWith("/admin/development"),
          },
        ]
      : []),
  ];

  return (
    <header
      className={`kf-header sticky top-0 z-50 w-full ${location === "/" ? "is-home" : ""}`}
    >
      <div className="kf-header-inner">
        <div className="flex items-center gap-8 xl:gap-12">
          <KredifloLogo onClick={close} testId="link-logo" />
          <nav
            className="hidden items-center gap-5 lg:flex xl:gap-8"
            aria-label="Main"
          >
            <DropdownMenu>
              <DropdownMenuTrigger
                className={`kf-navlink ${NAV_PRODUCTS.some((p) => p.href === location) ? "is-active" : ""}`}
                data-testid="button-products-menu"
              >
                Products <ChevronDown aria-hidden="true" />
              </DropdownMenuTrigger>
              <DropdownMenuContent align="start" className="w-72 p-2">
                {NAV_PRODUCTS.map((p) => (
                  <DropdownMenuItem key={p.href} asChild>
                    <Link
                      href={p.href}
                      className="flex w-full cursor-pointer items-center gap-3.5 p-2"
                      data-testid={`nav-product-${p.href.slice(1)}`}
                    >
                      <span className="kf-menu-door">
                        <img src={p.image} alt="" />
                      </span>
                      <span>
                        <span className="block text-base font-semibold leading-tight">
                          {p.label}
                        </span>
                        <span className="mt-1 block text-sm leading-none text-muted-foreground">
                          {p.sub}
                        </span>
                      </span>
                    </Link>
                  </DropdownMenuItem>
                ))}
              </DropdownMenuContent>
            </DropdownMenu>
            {links.map((l) => (
              <Link
                key={l.href}
                href={l.href}
                className={`kf-navlink ${l.active ? "is-active" : ""}`}
                aria-current={l.active ? "page" : undefined}
                data-testid={`nav-link-${l.href.slice(1).replace(/\//g, "-")}`}
              >
                {l.label}
              </Link>
            ))}
          </nav>
        </div>

        <div className="hidden items-center gap-1.5 lg:flex">
          <ThemeMenu align="end" id="desktop" />
          <AccountMenu />
        </div>

        <button
          type="button"
          className="kf-headbtn is-icon lg:!hidden"
          onClick={() => setMobileOpen((v) => !v)}
          aria-label={mobileOpen ? "Close menu" : "Open menu"}
          aria-expanded={mobileOpen}
          aria-controls="kf-mobile-menu"
          data-testid="button-mobile-menu"
        >
          {mobileOpen ? <X /> : <Menu />}
        </button>
      </div>
      {mobileOpen && <MobileMenu close={close} />}
    </header>
  );
}
