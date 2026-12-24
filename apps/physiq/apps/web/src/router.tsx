import { useEffect, useState } from "react";
import {
  createRootRoute,
  createRoute,
  createRouter,
  Link,
  Outlet,
  redirect,
  RouterProvider,
  useNavigate,
  useRouterState,
} from "@tanstack/react-router";
import { QueryClient, QueryClientProvider, useQuery, useQueryClient } from "@tanstack/react-query";
import { LogOut, WifiOff } from "lucide-react";
import { Button } from "./components/ui/button.js";
import { authClient } from "./lib/auth.js";
import { ThemeSelector } from "@pdm/theme/selector";
import { apiRequest } from "./lib/api.js";
import { ProfilePage } from "./pages/profile-page.js";
import { ProgramPage } from "./pages/program-page.js";
import { SupportPage } from "./pages/support-page.js";

const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      retry: 1,
      refetchOnWindowFocus: false,
    },
  },
});

function RootLayout() {
  const { data: session } = authClient.useSession();
  const queryClient = useQueryClient();
  const pathname = useRouterState({ select: (state) => state.location.pathname });
  const navigate = useNavigate();
  const [online, setOnline] = useState(navigator.onLine);
  const [signOutError, setSignOutError] = useState("");

  useEffect(() => {
    const handleOnline = () => setOnline(true);
    const handleOffline = () => setOnline(false);
    window.addEventListener("online", handleOnline);
    window.addEventListener("offline", handleOffline);
    return () => {
      window.removeEventListener("online", handleOnline);
      window.removeEventListener("offline", handleOffline);
    };
  }, []);

  useEffect(() => {
    if (session && pathname === "/") void navigate({ to: "/profile" });
  }, [session, pathname, navigate]);

  const signOut = async () => {
    setSignOutError("");
    const result = await authClient.signOut();
    if (result.error) {
      setSignOutError(result.error.message ?? "La déconnexion a échoué.");
      return;
    }
    queryClient.removeQueries({ queryKey: ["billing", "credits"] });
    await navigate({ to: "/" });
  };

  const authenticatedPage =
    pathname === "/profile" || pathname === "/program" || pathname === "/support";
  const creditsQuery = useQuery({
    queryKey: ["billing", "credits"],
    queryFn: () => apiRequest<{ credits: number }>("/api/billing/credits"),
    enabled: authenticatedPage && Boolean(session),
  });
  const creditsLabel = creditsQuery.isError
    ? "Crédits indisponibles"
    : creditsQuery.data
      ? `${creditsQuery.data.credits} crédit${creditsQuery.data.credits === 1 ? "" : "s"}`
      : "… crédits";
  const creditsIndicator = (
    <span
      aria-live="polite"
      className="inline-flex whitespace-nowrap rounded-lg border border-line bg-panel-soft px-2 py-1 text-[10px] text-muted sm:px-3 sm:py-2 sm:text-xs"
      role={creditsQuery.isError ? "alert" : "status"}
    >
      {creditsLabel}
    </span>
  );

  return (
    <div className="min-h-screen bg-ink text-white">
      {authenticatedPage && (
        <header className="border-b border-line">
          <div className="mx-auto flex min-h-16 max-w-7xl flex-wrap items-center justify-between gap-y-1 px-5 sm:px-8">
            <Link className="inline-flex items-center gap-2.5" to="/profile">
              <span className="font-logo text-[1.375rem] tracking-[0.04em] text-lime">PHYSIQ</span>
            </Link>
            <nav aria-label="Navigation principale" className="flex items-center gap-0 sm:gap-1">
              <Link
                activeProps={{ className: "bg-panel-soft text-white" }}
                className="rounded-lg px-2 py-2 text-xs text-muted hover:text-white sm:px-3 sm:text-sm"
                to="/profile"
              >
                Profil
              </Link>
              <Link
                activeProps={{ className: "bg-panel-soft text-white" }}
                className="rounded-lg px-2 py-2 text-xs text-muted hover:text-white sm:px-3 sm:text-sm"
                to="/program"
              >
                Programme
              </Link>
              <Link
                activeProps={{ className: "bg-panel-soft text-white" }}
                className="rounded-lg px-2 py-2 text-xs text-muted hover:text-white sm:px-3 sm:text-sm"
                to="/support"
              >
                Support
              </Link>
              <span className="hidden sm:inline-flex">{creditsIndicator}</span>
              <Button
                aria-label="Se déconnecter"
                className="ml-1"
                onClick={() => void signOut()}
                size="small"
                variant="ghost"
              >
                <LogOut size={17} />
                <span className="hidden sm:inline">Quitter</span>
              </Button>
              <ThemeSelector />
            </nav>
            <div className="basis-full pb-2 sm:hidden">{creditsIndicator}</div>
          </div>
        </header>
      )}
      {!online && (
        <div className="flex items-center justify-center gap-2 bg-amber-300 px-4 py-2 text-xs font-medium text-ink">
          <WifiOff size={14} />
          Hors ligne — les photos et la génération demandent une connexion.
        </div>
      )}
      {signOutError && (
        <p className="mx-auto max-w-7xl px-5 pt-4 text-sm text-red-300" role="alert">{signOutError}</p>
      )}
      <Outlet />
    </div>
  );
}

const rootRoute = createRootRoute({ component: RootLayout });

function HubRedirect() {
  useEffect(() => {
    window.location.assign(import.meta.env.VITE_HUB_URL ?? "http://127.0.0.1:5174");
  }, []);
  return <main className="grid min-h-screen place-items-center text-muted">Redirection vers PDMMaxing…</main>;
}

const authRoute = createRoute({
  getParentRoute: () => rootRoute,
  path: "/",
  component: HubRedirect,
});
const profileRoute = createRoute({
  getParentRoute: () => rootRoute,
  path: "/profile",
  beforeLoad: async () => {
    const result = await authClient.getSession();
    if (!result.data) throw redirect({ to: "/" });
  },
  component: ProfilePage,
});
const programRoute = createRoute({
  getParentRoute: () => rootRoute,
  path: "/program",
  beforeLoad: async () => {
    const result = await authClient.getSession();
    if (!result.data) throw redirect({ to: "/" });
  },
  component: ProgramPage,
});
const supportRoute = createRoute({
  getParentRoute: () => rootRoute,
  path: "/support",
  beforeLoad: async () => {
    const result = await authClient.getSession();
    if (!result.data) throw redirect({ to: "/" });
  },
  component: SupportPage,
});

const routeTree = rootRoute.addChildren([authRoute, profileRoute, programRoute, supportRoute]);
const router = createRouter({ routeTree });

declare module "@tanstack/react-router" {
  interface Register {
    router: typeof router;
  }
}

export function App() {
  return (
    <QueryClientProvider client={queryClient}>
      <RouterProvider router={router} />
    </QueryClientProvider>
  );
}
