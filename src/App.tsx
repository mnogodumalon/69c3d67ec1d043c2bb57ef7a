import { HashRouter, Routes, Route } from 'react-router-dom';
import { ActionsProvider } from '@/context/ActionsContext';
import { Layout } from '@/components/Layout';
import DashboardOverview from '@/pages/DashboardOverview';
import AdminPage from '@/pages/AdminPage';
import KategorienPage from '@/pages/KategorienPage';
import ProduktePage from '@/pages/ProduktePage';
import EinkaeufePage from '@/pages/EinkaeufePage';
import VerbrauchPage from '@/pages/VerbrauchPage';
import BudgetPage from '@/pages/BudgetPage';

export default function App() {
  return (
    <HashRouter>
      <ActionsProvider>
        <Routes>
          <Route element={<Layout />}>
            <Route index element={<DashboardOverview />} />
            <Route path="kategorien" element={<KategorienPage />} />
            <Route path="produkte" element={<ProduktePage />} />
            <Route path="einkaeufe" element={<EinkaeufePage />} />
            <Route path="verbrauch" element={<VerbrauchPage />} />
            <Route path="budget" element={<BudgetPage />} />
            <Route path="admin" element={<AdminPage />} />
          </Route>
        </Routes>
      </ActionsProvider>
    </HashRouter>
  );
}
