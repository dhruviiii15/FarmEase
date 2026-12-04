import { AppProvider } from '@/context/AppContext';
import { RouterProvider, useNavigate } from '@/router';
import Navbar from '@/components/Navbar';
import Footer from '@/components/Footer';
import MobileNav from '@/components/MobileNav';
import LandingPage from '@/pages/LandingPage';
import EquipmentMarketplacePage from '@/pages/EquipmentMarketplacePage';
import TaskMarketplacePage from '@/pages/TaskMarketplacePage';
import EquipmentDetailPage from '@/pages/EquipmentDetailPage';
import LoginPage from '@/pages/LoginPage';
import RegisterPage from '@/pages/RegisterPage';
import ForgotPasswordPage from '@/pages/ForgotPasswordPage';
import FarmerDashboardPage from '@/pages/FarmerDashboardPage';
import OwnerDashboardPage from '@/pages/OwnerDashboardPage';
import AboutPage from '@/pages/AboutPage';
import ProfilePage from '@/pages/ProfilePage';

function AppRoutes() {
  const { route } = useNavigate();

  switch (route.name) {
    case 'browse':
      return <EquipmentMarketplacePage />;
    case 'tasks':
      return <TaskMarketplacePage />;
    case 'about':
      return <AboutPage />;
    case 'login':
      return <LoginPage />;
    case 'register':
      return <RegisterPage />;
    case 'forgot-password':
      return <ForgotPasswordPage />;
    case 'farmer-dashboard':
      return <FarmerDashboardPage />;
    case 'owner-dashboard':
      return <OwnerDashboardPage />;
    case 'profile':
      return <ProfilePage />;
    case 'equipment-detail':
      return <EquipmentDetailPage id={route.id} />;
    default:
      return <LandingPage />;
  }
}

export default function App() {
  return (
    <AppProvider>
      <RouterProvider>
        <div className="flex min-h-screen flex-col">
          <Navbar />
          <main className="flex-1">
            <AppRoutes />
          </main>
          <Footer />
          <MobileNav />
        </div>
      </RouterProvider>
    </AppProvider>
  );
}
