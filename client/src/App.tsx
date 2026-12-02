import { BrowserRouter, Route, Routes } from 'react-router';
import Layout from './components/Layout';
import Dashboard from './pages/Dashboard';
import Practice from './pages/Practice';
import Bank from './pages/Bank';
import Years from './pages/Years';
import Performance from './pages/Performance';
import Coverage from './pages/Coverage';
import Admin from './pages/Admin';
import Settings from './pages/Settings';
import { MockList, MockResult, MockRun } from './pages/Mocks';

export default function App() {
  return (
    <BrowserRouter>
      <Routes>
        <Route element={<Layout />}>
          <Route index element={<Dashboard />} />
          <Route path="bank" element={<Bank />} />
          <Route path="practice" element={<Practice />} />
          <Route path="practice/years" element={<Years />} />
          <Route path="search" element={<Practice search />} />
          <Route path="mocks" element={<MockList />} />
          <Route path="mocks/run/:id" element={<MockRun />} />
          <Route path="mocks/result/:id" element={<MockResult />} />
          <Route path="performance" element={<Performance />} />
          <Route path="coverage" element={<Coverage />} />
          <Route path="admin" element={<Admin />} />
          <Route path="settings" element={<Settings />} />
          <Route path="*" element={<p>Page not found.</p>} />
        </Route>
      </Routes>
    </BrowserRouter>
  );
}
