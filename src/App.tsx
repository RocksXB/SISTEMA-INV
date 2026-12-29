import { lazy, Suspense, type ReactNode } from "react";
import { Navigate, Route, Routes } from "react-router-dom";
import { Layout } from "./components/Layout";
import { Loading } from "./components/Ui";
import { useAuth } from "./features/auth/AuthContext";
import { AdminPage } from "./pages/AdminPage";
import { CharactersPage } from "./pages/CharactersPage";
import { LoginPage } from "./pages/LoginPage";
import { SystemPage } from "./pages/SystemPage";
const AparicoesPage = lazy(() => import("./pages/AparicoesPage"));
const CampaignCalendarPage = lazy(() => import("./pages/CampaignCalendarPage"));
const SquadsPage = lazy(() => import("./pages/SquadsPage"));
const MapPage = lazy(() => import("./pages/MapPage"));
const FamilyPage = lazy(() => import("./pages/FamilyPage"));
function Private({
  admin = false,
  children,
}: {
  admin?: boolean;
  children: ReactNode;
}) {
  const { user, profile, loading } = useAuth();
  if (loading) return <Loading label="Verificando credenciais..." />;
  if (!user) return <Navigate to="/login" replace />;
  if (!profile)
    return (
      <main className="center-state">
        <b>ACESSO INCOMPLETO</b>
        <span>Perfil Firestore não localizado. Contate o administrador.</span>
      </main>
    );
  if (admin && profile.role !== "admin")
    return <Navigate to="/characters" replace />;
  return children;
}
export default function App() {
  return (
    <Routes>
      <Route path="/login" element={<LoginPage />} />
      <Route
        element={
          <Private>
            <Layout />
          </Private>
        }
      >
        <Route index element={<Navigate to="/characters" replace />} />
        <Route path="/characters" element={<CharactersPage />} />
        <Route path="/aparicoes" element={<Suspense fallback={<Loading />}><AparicoesPage /></Suspense>} />
        <Route path="/calendario" element={<Suspense fallback={<Loading />}><CampaignCalendarPage /></Suspense>} />
        <Route path="/mapa" element={<Suspense fallback={<Loading />}><MapPage /></Suspense>} />
        <Route path="/arvore" element={<Suspense fallback={<Loading />}><FamilyPage /></Suspense>} />
        <Route path="/esquadroes" element={<Suspense fallback={<Loading />}><SquadsPage /></Suspense>} />
        <Route path="/system/:characterId" element={<SystemPage />} />
        <Route
          path="/admin"
          element={
            <Private admin>
              <AdminPage />
            </Private>
          }
        />
      </Route>
      <Route path="*" element={<Navigate to="/characters" replace />} />
    </Routes>
  );
}
