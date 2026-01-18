import { Routes, Route, Navigate } from 'react-router-dom';
import { useAppStore } from './store';
import Layout from './components/Layout';
import Dashboard from './pages/Dashboard';
import EditPlan from './pages/EditPlan';
import Accounts from './pages/Accounts';
import DebtCards from './pages/DebtCards';
import Forecasting from './pages/Forecasting';
import Changelog from './pages/Changelog';
import ScenarioSelector from './pages/ScenarioSelector';
import Welcome from './pages/Welcome';

function App() {
  const { scenarios, activeScenarioId } = useAppStore();

  // If no scenarios exist, show welcome/setup
  if (scenarios.length === 0) {
    return <Welcome />;
  }

  // If no active scenario, show selector
  if (!activeScenarioId) {
    return <ScenarioSelector />;
  }

  return (
    <Layout>
      <Routes>
        <Route path="/" element={<Dashboard />} />
        <Route path="/edit" element={<EditPlan />} />
        <Route path="/accounts" element={<Accounts />} />
        <Route path="/debt" element={<DebtCards />} />
        <Route path="/forecast" element={<Forecasting />} />
        <Route path="/changelog" element={<Changelog />} />
        <Route path="/scenarios" element={<ScenarioSelector />} />
        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>
    </Layout>
  );
}

export default App;
