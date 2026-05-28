import { Routes, Route, Navigate } from "react-router-dom";
import { FleetProvider } from "./context/FleetContext";
import Layout from "./components/Layout";
import Overview from "./pages/Overview";
import TruckDetail from "./pages/TruckDetail";
import FuelIntelligence from "./pages/FuelIntelligence";

export default function App() {
  return (
    <FleetProvider>
      <Layout>
        <Routes>
          <Route path="/" element={<Navigate to="/overview" replace />} />
          <Route path="/overview" element={<Overview />} />
          <Route path="/trucks/:truckId" element={<TruckDetail />} />
          <Route path="/fuel" element={<FuelIntelligence />} />
        </Routes>
      </Layout>
    </FleetProvider>
  );
}
