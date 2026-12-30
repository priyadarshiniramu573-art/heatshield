import React from 'react';
import { BrowserRouter as Router, Routes, Route, Navigate } from 'react-router-dom';
import { Layout } from './components/Layout';
import Landing from './pages/Landing';
import Login from './pages/Login';
import WorkerRegister from './pages/WorkerRegister';
import WorkerDashboard from './pages/WorkerDashboard';
import AdminDashboard from './pages/AdminDashboard';
import WorkersDirectory from './pages/WorkersDirectory';
import ClimateRiskMap from './pages/ClimateRiskMap';
import ParametricTrigger from './pages/ParametricTrigger';
import Claims from './pages/Claims';
import FraudMonitoring from './pages/FraudMonitoring';
import DatasetsAndDB from './pages/DatasetsAndDB';

export default function App() {
  return (
    <Router>
      <Routes>
        {/* Entry Point: Login Page First */}
        <Route path="/" element={<Login />} />
        <Route path="/login" element={<Login />} />
        <Route path="/landing" element={<Landing />} />
        <Route path="/register" element={<WorkerRegister />} />
        <Route path="/worker/:id" element={<WorkerDashboard />} />
        <Route path="/worker" element={<WorkerDashboard />} />

        {/* Admin Command Center Pages */}
        <Route
          path="/dashboard"
          element={
            <Layout>
              <AdminDashboard />
            </Layout>
          }
        />
        <Route
          path="/workers"
          element={
            <Layout>
              <WorkersDirectory />
            </Layout>
          }
        />
        <Route
          path="/map"
          element={
            <Layout>
              <ClimateRiskMap />
            </Layout>
          }
        />
        <Route
          path="/triggers"
          element={
            <Layout>
              <ParametricTrigger />
            </Layout>
          }
        />
        <Route
          path="/claims"
          element={
            <Layout>
              <Claims />
            </Layout>
          }
        />
        <Route
          path="/fraud"
          element={
            <Layout>
              <FraudMonitoring />
            </Layout>
          }
        />
        <Route
          path="/datasets"
          element={
            <Layout>
              <DatasetsAndDB />
            </Layout>
          }
        />

        {/* Fallback */}
        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>
    </Router>
  );
}
