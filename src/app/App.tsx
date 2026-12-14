import { Suspense, lazy, useEffect, useState } from 'react';
import { HashRouter, Navigate, Route, Routes, useLocation } from 'react-router-dom';
import { Layout } from '../components/layout/Layout';
import { getSettings } from '../services/settingsService';
import { RatingPopup } from '../components/feedback/RatingPopup';

const Dashboard = lazy(() =>
  import('../pages/Dashboard').then((module) => ({ default: module.Dashboard })),
);
const ProfitCalculator = lazy(() =>
  import('../pages/ProfitCalculator').then((module) => ({ default: module.ProfitCalculator })),
);
const Orders = lazy(() => import('../pages/Orders').then((module) => ({ default: module.Orders })));
const Inventory = lazy(() =>
  import('../pages/Inventory').then((module) => ({ default: module.Inventory })),
);
const CourierCalculator = lazy(() =>
  import('../pages/CourierCalculator').then((module) => ({ default: module.CourierCalculator })),
);
const AdsCalculator = lazy(() =>
  import('../pages/AdsCalculator').then((module) => ({ default: module.AdsCalculator })),
);
const Expenses = lazy(() =>
  import('../pages/Expenses').then((module) => ({ default: module.Expenses })),
);
const Analytics = lazy(() =>
  import('../pages/Analytics').then((module) => ({ default: module.Analytics })),
);
const Reports = lazy(() => import('../pages/Reports').then((module) => ({ default: module.Reports })));
const Settings = lazy(() =>
  import('../pages/Settings').then((module) => ({ default: module.Settings })),
);

function ScrollToTop() {
  const { pathname } = useLocation();
  useEffect(() => {
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }, [pathname]);
  return null;
}

export function App() {
  const [businessName, setBusinessName] = useState('My Business');

  useEffect(() => {
    let active = true;
    void getSettings()
      .then((settings) => {
        if (active) setBusinessName(settings.businessName);
      })
      .catch(() => undefined);
    return () => {
      active = false;
    };
  }, []);

  return (
    <HashRouter>
      <ScrollToTop />
      <Layout businessName={businessName}>
        <Suspense
          fallback={
            <div className="panel" aria-busy="true">
              <p className="muted">Loading page…</p>
            </div>
          }
        >
          <Routes>
            <Route path="/" element={<Dashboard />} />
            <Route path="/profit-calculator" element={<ProfitCalculator />} />
            <Route path="/orders" element={<Orders />} />
            <Route path="/inventory" element={<Inventory />} />
            <Route path="/courier-calculator" element={<CourierCalculator />} />
            <Route path="/ads-calculator" element={<AdsCalculator />} />
            <Route path="/expenses" element={<Expenses />} />
            <Route path="/analytics" element={<Analytics />} />
            <Route path="/reports" element={<Reports />} />
            <Route path="/settings" element={<Settings />} />
            <Route path="*" element={<Navigate to="/" replace />} />
          </Routes>
        </Suspense>
      </Layout>
      <RatingPopup />
    </HashRouter>
  );
}
