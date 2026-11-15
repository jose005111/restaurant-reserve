import { CatalogNavigation } from "@/components/menu/catalog-navigation";
import { PageReveal } from "@/components/app/page-reveal";
import { useEffect, useState } from "react";
import { useQueryClient } from "@tanstack/react-query";
import {
  Link,
  Outlet,
  createFileRoute,
  redirect,
  useLocation,
  useNavigate,
} from "@tanstack/react-router";
import {
  BarChart3,
  Building2,
  ChevronDown,
  ChevronRight,
  ClipboardList,
  FolderOpen,
  Gauge,
  LayoutDashboard,
  LogOut,
  Menu,
  Package,
  Palette,
  PanelLeftClose,
  PanelLeftOpen,
  QrCode,
  Store,
  UtensilsCrossed,
  UserRound,
  Users,
  X,
} from "lucide-react";
import { AnimatePresence, motion, useReducedMotion } from "motion/react";
import { cn } from "cn";
import { toast } from "sonner";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { ThemeToggle } from "@/components/theme/theme-toggle";
import { useBranding } from "@/hooks/use-branding";
import { applyBranding, resetBranding } from "@/lib/branding";
import { useAuthStore } from "@/stores/auth-store";
import { UserRole, type AuthUser } from "@/types/api";

const SIDEBAR_STORAGE_KEY = "restaurant-reserve.sidebar-collapsed";

export const Route = createFileRoute("/app")({
  beforeLoad: () => {
    if (!useAuthStore.getState().token) {
      throw redirect({ to: "/login" });
    }
  },
  component: AppLayout,
});

type NavGroup = "Operação" | "Gestão" | "Plataforma";
const groupOrder: NavGroup[] = ["Operação", "Gestão", "Plataforma"];

interface NavItem {
  label: string;
  group: NavGroup;
  to?:
    | "/app"
    | "/app/dashboard"
    | "/app/onboarding"
    | "/app/restaurants"
    | "/app/tables"
    | "/app/team"
    | "/app/users"
    | "/app/links"
    | "/app/menu"
    | "/app/menu/categories"
    | "/app/menu/products"
    | "/app/orders"
    | "/app/reports";
  icon: typeof LayoutDashboard;
  roles: UserRole[];
  soon?: boolean;
  children?: NavItem[];
}

const navItems: NavItem[] = [
  {
    label: "Visão geral",
    group: "Operação",
    to: "/app",
    icon: LayoutDashboard,
    roles: [UserRole.SUPER_ADMIN, UserRole.ADMIN, UserRole.COUNTER],
  },
  {
    label: "Dashboard",
    group: "Operação",
    to: "/app/dashboard",
    icon: Gauge,
    roles: [UserRole.ADMIN, UserRole.COUNTER],
  },
  {
    label: "Pedidos",
    group: "Operação",
    to: "/app/orders",
    icon: ClipboardList,
    roles: [UserRole.ADMIN, UserRole.COUNTER],
  },
  {
    label: "Identidade",
    group: "Gestão",
    to: "/app/onboarding",
    icon: Palette,
    roles: [UserRole.ADMIN],
  },
  {
    label: "Menu",
    group: "Gestão",
    to: "/app/menu",
    icon: UtensilsCrossed,
    roles: [UserRole.ADMIN],
    children: [
      {
        label: "Categorias",
        group: "Gestão",
        to: "/app/menu/categories",
        icon: FolderOpen,
        roles: [UserRole.ADMIN],
      },
      {
        label: "Produtos",
        group: "Gestão",
        to: "/app/menu/products",
        icon: Package,
        roles: [UserRole.ADMIN],
      },
    ],
  },
  {
    label: "Mesas",
    group: "Gestão",
    to: "/app/tables",
    icon: Store,
    roles: [UserRole.ADMIN],
  },
  {
    label: "Equipa",
    group: "Gestão",
    to: "/app/team",
    icon: Users,
    roles: [UserRole.ADMIN],
  },
  {
    label: "Links & QR",
    group: "Gestão",
    to: "/app/links",
    icon: QrCode,
    roles: [UserRole.ADMIN],
  },
  {
    label: "Relatórios",
    group: "Gestão",
    to: "/app/reports",
    icon: BarChart3,
    roles: [UserRole.ADMIN],
  },
  {
    label: "Restaurantes",
    group: "Plataforma",
    to: "/app/restaurants",
    icon: Building2,
    roles: [UserRole.SUPER_ADMIN],
  },
  {
    label: "Utilizadores",
    group: "Plataforma",
    to: "/app/users",
    icon: Users,
    roles: [UserRole.SUPER_ADMIN],
  },
];

function matchesPath(to: string | undefined, pathname: string) {
  if (!to) return false;
  return to === "/app"
    ? pathname === "/app"
    : pathname === to || pathname.startsWith(`${to}/`);
}

function AppLayout() {
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const pathname = useLocation({ select: (location) => location.pathname });
  const user = useAuthStore((state) => state.user);
  const clearSession = useAuthStore((state) => state.clearSession);
  const { data: branding } = useBranding();
  const reduceMotion = useReducedMotion();
  const [collapsed, setCollapsed] = useState(() =>
    typeof window === "undefined"
      ? false
      : window.localStorage.getItem(SIDEBAR_STORAGE_KEY) === "true",
  );
  const [mobileOpen, setMobileOpen] = useState(false);

  useEffect(() => {
    if (branding) {
      applyBranding(branding, { surfaces: false });
    }
  }, [branding]);

  if (!user) {
    return null;
  }

  const items = navItems.filter((item) => item.roles.includes(user.role));
  const groups = groupOrder
    .map((label) => ({
      label,
      items: items.filter((item) => item.group === label),
    }))
    .filter((group) => group.items.length > 0);
  const pageTitle =
    items
      .flatMap((item) => [item, ...(item.children ?? [])])
      .filter((item) => matchesPath(item.to, pathname))
      .sort((a, b) => (b.to?.length ?? 0) - (a.to?.length ?? 0))[0]?.label ??
    "Painel";

  const toggleCollapsed = () => {
    setCollapsed((value) => {
      const next = !value;
      window.localStorage.setItem(SIDEBAR_STORAGE_KEY, String(next));
      return next;
    });
  };

  const handleLogout = async () => {
    clearSession();
    queryClient.clear();
    resetBranding();
    toast.success("Sessão terminada");
    await navigate({ to: "/login" });
  };

  const initials = user.name
    .split(" ")
    .filter(Boolean)
    .slice(0, 2)
    .map((part) => part[0]?.toUpperCase())
    .join("");

  const roleLabel =
    user.role === UserRole.SUPER_ADMIN
      ? "Administrador da plataforma"
      : user.role === UserRole.ADMIN
        ? "Administrador"
        : "Balcão";

  return (
    <div className="min-h-dvh bg-background md:flex">
      <a
        href="#conteudo"
        className="sr-only focus:not-sr-only focus:fixed focus:left-4 focus:top-4 focus:z-50 focus:rounded-lg focus:bg-card focus:p-3 focus:text-sm focus:font-medium focus:shadow-lg"
      >
        Saltar para o conteúdo
      </a>

      <aside
        className={cn(
          "sticky top-0 hidden h-dvh shrink-0 flex-col border-r border-sidebar-border bg-sidebar transition-[width] duration-200 md:flex",
          collapsed ? "w-[76px]" : "w-72",
        )}
      >
        <SidebarBrand collapsed={collapsed} roleLabel={roleLabel} />
        <SidebarNavigation
          groups={groups}
          pathname={pathname}
          collapsed={collapsed}
          onExpandSidebar={() => setCollapsed(false)}
        />
        <SidebarFooter
          collapsed={collapsed}
          user={user}
          initials={initials}
          roleLabel={roleLabel}
          onLogout={() => void handleLogout()}
        />
      </aside>

      <AnimatePresence>
        {mobileOpen ? (
          <div className="fixed inset-0 z-50 md:hidden">
            <motion.button
              type="button"
              aria-label="Fechar menu"
              className="absolute inset-0 bg-foreground/40 backdrop-blur-[1px]"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              transition={{ duration: reduceMotion ? 0 : 0.2 }}
              onClick={() => setMobileOpen(false)}
            />
            <motion.aside
              className="absolute inset-y-0 left-0 flex w-72 max-w-[85vw] flex-col border-r border-sidebar-border bg-sidebar shadow-2xl"
              initial={{ x: "-100%" }}
              animate={{ x: 0 }}
              exit={{ x: "-100%" }}
              transition={
                reduceMotion
                  ? { duration: 0 }
                  : { type: "spring", stiffness: 360, damping: 34 }
              }
              role="dialog"
              aria-modal="true"
              aria-label="Menu de navegação"
            >
              <SidebarBrand
                roleLabel={roleLabel}
                onClose={() => setMobileOpen(false)}
              />
              <SidebarNavigation
                groups={groups}
                pathname={pathname}
                onNavigate={() => setMobileOpen(false)}
              />
              <SidebarFooter
                user={user}
                initials={initials}
                roleLabel={roleLabel}
                onNavigate={() => setMobileOpen(false)}
                onLogout={() => void handleLogout()}
              />
            </motion.aside>
          </div>
        ) : null}
      </AnimatePresence>

      <div className="flex min-w-0 flex-1 flex-col">
        <header className="sticky top-0 z-30 flex h-[78px] items-center justify-between gap-3 border-b border-border bg-card/95 px-4 backdrop-blur sm:px-6 lg:px-8">
          <div className="flex min-w-0 items-center gap-2">
            <Button
              variant="ghost"
              size="icon"
              className="md:hidden"
              aria-label="Abrir menu"
              aria-expanded={mobileOpen}
              onClick={() => setMobileOpen(true)}
            >
              <Menu className="size-5" />
            </Button>
            <Button
              variant="ghost"
              size="icon"
              className="hidden md:inline-flex"
              aria-label={
                collapsed ? "Expandir barra lateral" : "Colapsar barra lateral"
              }
              onClick={toggleCollapsed}
            >
              {collapsed ? (
                <PanelLeftOpen className="size-5" />
              ) : (
                <PanelLeftClose className="size-5" />
              )}
            </Button>
            <span className="ml-1 flex size-9 items-center justify-center rounded-xl bg-primary text-primary-foreground md:hidden">
              <UtensilsCrossed className="size-5" />
            </span>
            <div className="min-w-0">
              <p className="hidden text-[11px] font-medium uppercase tracking-[0.14em] text-muted-foreground sm:block">
                {roleLabel} · Restaurant Reserve
              </p>
              <p className="truncate text-sm font-semibold sm:text-base">
                {pageTitle}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-1 sm:gap-2">
            <ThemeToggle />
            <span className="hidden h-8 w-px bg-border sm:block" />
            <DropdownMenu>
              <DropdownMenuTrigger asChild>
                <button
                  className="flex items-center gap-2 rounded-full py-1 pr-1 outline-none transition-colors hover:bg-muted/60 focus-visible:ring-2 focus-visible:ring-ring sm:pr-2"
                  aria-label="Abrir menu da conta"
                >
                  <Avatar className="size-9">
                    <AvatarFallback>{initials || "RR"}</AvatarFallback>
                  </Avatar>
                  <span className="hidden min-w-0 text-left sm:block">
                    <span className="block max-w-36 truncate text-sm font-medium">
                      {user.name}
                    </span>
                    <span className="block text-xs text-muted-foreground">
                      {roleLabel}
                    </span>
                  </span>
                  <ChevronDown className="hidden size-4 text-muted-foreground sm:block" />
                </button>
              </DropdownMenuTrigger>
              <DropdownMenuContent align="end" className="w-56">
                <DropdownMenuLabel>
                  <p className="text-sm font-medium">{user.name}</p>
                  <p className="truncate text-xs font-normal text-muted-foreground">
                    {user.email}
                  </p>
                </DropdownMenuLabel>
                <DropdownMenuSeparator />
                <DropdownMenuItem
                  onClick={() => void navigate({ to: "/app/profile" })}
                >
                  <UserRound className="size-4" />
                  O meu perfil
                </DropdownMenuItem>
                <DropdownMenuSeparator />
                <DropdownMenuItem onClick={() => void handleLogout()}>
                  <LogOut className="size-4" />
                  Terminar sessão
                </DropdownMenuItem>
              </DropdownMenuContent>
            </DropdownMenu>
          </div>
        </header>

        <main
          id="conteudo"
          className="mx-auto w-full max-w-[1500px] flex-1 p-4 pb-12 sm:p-6 lg:p-8 xl:p-10"
        >
          <PageReveal key={pathname}>
            <Outlet />
          </PageReveal>
        </main>
      </div>
    </div>
  );
}

function SidebarBrand({
  collapsed = false,
  roleLabel,
  onClose,
}: {
  collapsed?: boolean;
  roleLabel: string;
  onClose?: () => void;
}) {
  return (
    <div
      className={cn(
        "flex h-[78px] items-center border-b border-sidebar-border",
        collapsed ? "justify-center px-2" : "gap-3 px-5",
      )}
    >
      <span className="flex size-10 shrink-0 items-center justify-center rounded-xl bg-sidebar-primary text-sidebar-primary-foreground shadow-sm">
        <UtensilsCrossed className="size-5" aria-hidden="true" />
      </span>
      {!collapsed ? (
        <>
          <div className="min-w-0 flex-1 leading-tight">
            <p className="truncate text-sm font-bold tracking-tight">
              Restaurant Reserve
            </p>
            <p className="truncate text-[11px] font-medium uppercase tracking-[0.14em] text-muted-foreground">
              {roleLabel}
            </p>
          </div>
          {onClose ? (
            <Button
              variant="ghost"
              size="icon"
              aria-label="Fechar menu"
              className="shrink-0"
              onClick={onClose}
            >
              <X className="size-4" />
            </Button>
          ) : null}
        </>
      ) : null}
    </div>
  );
}

function SidebarNavigation({
  groups,
  pathname,
  collapsed = false,
  onNavigate,
  onExpandSidebar,
}: {
  groups: { label: NavGroup; items: NavItem[] }[];
  pathname: string;
  collapsed?: boolean;
  onNavigate?: () => void;
  onExpandSidebar?: () => void;
}) {
  const [openMenus, setOpenMenus] = useState<Record<string, boolean>>({});

  return (
    <nav
      aria-label="Navegação principal"
      className="flex-1 overflow-y-auto px-3 py-5"
    >
      {groups.map((group, index) => (
        <div key={group.label} className={index ? "mt-6" : ""}>
          <p
            className={cn(
              "mb-2 px-3 text-[11px] font-semibold uppercase tracking-[0.16em] text-muted-foreground",
              collapsed && "sr-only",
            )}
          >
            {group.label}
          </p>
          <div className="space-y-1">
            {group.items.map((item) => {
              const childActive = item.children?.some((child) =>
                matchesPath(child.to, pathname),
              );
              const expanded =
                openMenus[item.label] ?? Boolean(childActive);

              return (
                <NavEntry
                  key={item.label}
                  item={item}
                  active={matchesPath(item.to, pathname)}
                  childActive={Boolean(childActive)}
                  expanded={expanded}
                  onToggle={() => {
                    if (collapsed) {
                      onExpandSidebar?.();
                      setOpenMenus((menus) => ({
                        ...menus,
                        [item.label]: true,
                      }));
                      return;
                    }

                    setOpenMenus((menus) => ({
                      ...menus,
                      [item.label]: !expanded,
                    }));
                  }}
                  collapsed={collapsed}
                  onNavigate={onNavigate}
                />
              );
            })}
          </div>
        </div>
      ))}
    </nav>
  );
}

function SidebarFooter({
  collapsed = false,
  user,
  initials,
  roleLabel,
  onNavigate,
  onLogout,
}: {
  collapsed?: boolean;
  user: AuthUser;
  initials: string;
  roleLabel: string;
  onNavigate?: () => void;
  onLogout: () => void;
}) {
  return (
    <div className="space-y-3 border-t border-sidebar-border p-3">
      <Link
        to="/app/profile"
        onClick={onNavigate}
        title={collapsed ? "O meu perfil" : undefined}
        aria-label="Abrir o meu perfil"
        className={cn(
          "group flex items-center gap-3 rounded-xl bg-muted/70 p-2.5 transition-colors hover:bg-muted focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring",
          collapsed && "justify-center",
        )}
      >
        <span className="flex size-9 shrink-0 items-center justify-center rounded-full bg-sidebar-accent text-xs font-bold text-sidebar-accent-foreground">
          {initials || "RR"}
        </span>
        {!collapsed ? (
          <>
            <div className="min-w-0 flex-1">
              <p className="truncate text-xs font-semibold">{user.name}</p>
              <p className="truncate text-[11px] text-muted-foreground">
                {roleLabel}
              </p>
            </div>
            <ChevronRight
              className="size-4 shrink-0 text-muted-foreground opacity-0 transition-opacity group-hover:opacity-100"
              aria-hidden="true"
            />
          </>
        ) : null}
      </Link>
      <Button
        variant="ghost"
        className={cn(
          "w-full text-muted-foreground hover:text-foreground",
          collapsed ? "justify-center px-2" : "justify-start",
        )}
        onClick={onLogout}
        title="Terminar sessão"
      >
        <LogOut className="size-4" />
        {!collapsed ? "Terminar sessão" : null}
      </Button>
    </div>
  );
}

function NavEntry({
  item,
  active,
  childActive = false,
  expanded = false,
  onToggle,
  collapsed = false,
  onNavigate,
}: {
  item: NavItem;
  active: boolean;
  childActive?: boolean;
  expanded?: boolean;
  onToggle?: () => void;
  collapsed?: boolean;
  onNavigate?: () => void;
}) {
  const Icon = item.icon;
  const reduceMotion = useReducedMotion();
  const highlighted = active || childActive;
  const baseClass =
    "group flex min-h-11 items-center gap-3 rounded-xl px-3 text-sm font-medium transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring";
  const layoutClass = collapsed ? "justify-center" : "";
  const stateClass = highlighted
    ? "bg-sidebar-primary text-sidebar-primary-foreground"
    : "text-muted-foreground hover:bg-muted hover:text-foreground";

  if (item.children?.length) {
    const submenuId = `sidebar-${item.label
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, "-")}`;

    return (
      <div>
        <button
          type="button"
          title={collapsed ? item.label : undefined}
          aria-label={collapsed ? item.label : undefined}
          aria-expanded={expanded}
          aria-controls={submenuId}
          aria-current={childActive ? "page" : undefined}
          onClick={onToggle}
          className={cn(
            baseClass,
            layoutClass,
            stateClass,
            "w-full cursor-pointer text-left",
          )}
        >
          <Icon className="size-[18px] shrink-0" aria-hidden="true" />
          {!collapsed ? (
            <>
              <span className="flex-1 truncate text-left">{item.label}</span>
              <ChevronDown
                className={cn(
                  "size-4 transition-transform duration-200",
                  expanded && "rotate-180",
                )}
                aria-hidden="true"
              />
            </>
          ) : null}
        </button>
        <AnimatePresence initial={false}>
          {expanded && !collapsed ? (
            <motion.div
              id={submenuId}
              initial={{ height: 0, opacity: 0 }}
              animate={{ height: "auto", opacity: 1 }}
              exit={{ height: 0, opacity: 0 }}
              transition={{ duration: reduceMotion ? 0 : 0.2 }}
              className="overflow-hidden"
            >
              <CatalogNavigation
                onNavigate={() => {
                  if (!expanded) {
                    onToggle?.();
                  }
                  onNavigate?.();
                }}
              />
            </motion.div>
          ) : null}
        </AnimatePresence>
      </div>
    );
  }

  if (!item.to || item.soon) {
    return (
      <span
        className={cn(baseClass, layoutClass, "cursor-not-allowed opacity-60")}
        title={item.soon ? `${item.label} (em breve)` : item.label}
      >
        <Icon className="size-[18px] shrink-0" />
        {!collapsed ? (
          <>
            <span className="flex-1">{item.label}</span>
            {item.soon ? (
              <Badge variant="secondary" className="text-[10px]">
                Em breve
              </Badge>
            ) : null}
          </>
        ) : null}
      </span>
    );
  }

  return (
    <>
      <Link
        to={item.to}
        title={item.label}
        aria-current={active ? "page" : undefined}
        onClick={onNavigate}
        className={cn(baseClass, layoutClass, stateClass)}
      >
        <Icon className="size-[18px] shrink-0" aria-hidden="true" />
        {!collapsed ? (
          <>
            <span className="flex-1 truncate">{item.label}</span>
            <ChevronRight
              className="size-4 opacity-0 transition-opacity group-hover:opacity-60"
              aria-hidden="true"
            />
          </>
        ) : null}
      </Link>
    </>
  );
}
