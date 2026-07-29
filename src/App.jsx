import React from 'react';
import { BrowserRouter as Router, Routes, Route, useLocation, useNavigate } from 'react-router-dom';
import Navbar from './components/Navbar';
import BottomNavbar from './components/BottomNavbar';
import HeroSection from './components/HeroSection';
import FeaturesSection from './components/FeaturesSection';
import Footer from './components/Footer';
import CookieConsent from './components/CookieConsent';
import OfflineDetector from './components/OfflineDetector';
import DiplomaSearchPage from './pages/index';
import Login from './pages/Login';
import Register from './pages/Register';
import { AuthProvider, useAuth } from './auth/AuthContext';
import Onboarding from './pages/Onboarding';
import ForgotPassword from './pages/ForgotPassword';
import ResetPassword from './pages/ResetPassword';
import AIAssistant from './pages/AIAssistant';
import Colleges from './pages/Colleges';
import Guide from './pages/Guide';
import ChangePassword from './pages/ChangePassword';
import Profile from './pages/Profile';
import CollegeOptionsGenerator from './components/CollegeOptionsGenerator';
import Subscription from './pages/Subscription';
import Cutoffs from './pages/Cutoffs';
import AdminDashboard from './pages/AdminDashboard';
import CollegeDetails from './pages/CollegeDetails';
import SeatMatrix from './pages/SeatMatrix';
import PrivacyPolicy from './pages/PrivacyPolicy';
import CookiePolicy from './pages/CookiePolicy';
import TermsOfUse from './pages/TermsOfUse';
import RefundPolicy from './pages/RefundPolicy';
import AboutUs from './pages/AboutUs';
import ContactUs from './pages/ContactUs';


function ScrollToTop() {
  const { pathname } = useLocation();

  React.useEffect(() => {
    window.scrollTo(0, 0);

    // Set page title dynamically for browser tabs, Google Search crawlers, and Analytics tracking
    const titles = {
      '/': 'DiplomaSenior: Home ✔️ | Direct Second Year Engineering (DSE/DSY) Admission Guidance Portal',
      '/login': 'Login ✔️ | DiplomaSenior DSE Guidance Portal',
      '/register': 'Register ✔️ | DiplomaSenior DSE Guidance Portal',
      '/onboarding': 'Onboarding ✔️ | DiplomaSenior DSE Guidance Portal',
      '/forgot-password': 'Forgot Password ✔️ | DiplomaSenior DSE Guidance Portal',
      '/reset-password': 'Reset Password ✔️ | DiplomaSenior DSE Guidance Portal',
      '/ai': 'AI Assistant ✔️ | DiplomaSenior DSE Guidance Portal',
      '/subscription': 'Subscription Plans ✔️ | DiplomaSenior DSE Guidance Portal',
      '/change-password': 'Change Password ✔️ | DiplomaSenior DSE Guidance Portal',
      '/profile': 'My Profile ✔️ | DiplomaSenior DSE Guidance Portal',
      '/colleges': 'Engineering Colleges ✔️ | DiplomaSenior DSE Guidance Portal',
      '/seat-matrix': 'DSE Seat Matrix ✔️ | DiplomaSenior DSE Guidance Portal',
      '/courses': 'College Cutoffs ✔️ | DiplomaSenior DSE Guidance Portal',
      '/guide': 'DSE Admission Guide ✔️ | DiplomaSenior DSE Guidance Portal',
      '/about': 'College Option Generator ✔️ | DiplomaSenior DSE Guidance Portal',
      '/admin': 'Admin Dashboard ✔️ | DiplomaSenior DSE Guidance Portal',
      '/privacy': 'Privacy Policy ✔️ | DiplomaSenior DSE Guidance Portal',
      '/cookies': 'Cookie Policy ✔️ | DiplomaSenior DSE Guidance Portal',
      '/terms': 'Terms of Service ✔️ | DiplomaSenior DSE Guidance Portal',
      '/refund-policy': 'Refund Policy ✔️ | DiplomaSenior DSE Guidance Portal',
      '/about-us': 'About Us ✔️ | DiplomaSenior DSE Guidance Portal',
      '/contact': 'Contact Us ✔️ | DiplomaSenior DSE Guidance Portal'
    };

    let title = titles[pathname];
    if (!title && pathname.startsWith('/colleges/')) {
      title = 'College Details ✔️ | DiplomaSenior DSE Guidance Portal';
    }

    document.title = title || 'DiplomaSenior ✔️ | DSE & DSY Admission Guidance Portal';
  }, [pathname]);

  return null;
}

function RouteGuard({ children }) {
  const { user, loading } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();

  React.useEffect(() => {
    if (loading) return;
    if (user) {
      if (user.role !== 'admin' && !user.hasProfile) {
        const allowedPaths = ['/onboarding', '/login', '/register', '/privacy', '/cookies', '/terms', '/refund-policy', '/about-us', '/contact'];
        if (!allowedPaths.includes(location.pathname)) {
          navigate('/onboarding', { replace: true });
        }
      }
    }
  }, [user, loading, location.pathname, navigate]);

  return children;
}

export default function App() {
  const handleSearch = (query) => {
    // Scroll to search section and trigger search
    const searchSection = document.getElementById('search-section');
    if (searchSection) {
      searchSection.scrollIntoView({ behavior: 'smooth' });
      // You can also trigger the search functionality here
    }
  };

  return (
    <Router>
      <OfflineDetector />
      <ScrollToTop />
      <AuthProvider>
        <RouteGuard>
          <div className="min-h-screen pb-16 md:pb-0">
            <Navbar />
            <BottomNavbar />
            <Routes>
              <Route path="/" element={
                <>
                  <HeroSection onSearch={handleSearch} />
                  <FeaturesSection />
                </>
              } />
              <Route path="/login" element={<Login />} />
              <Route path="/register" element={<Register />} />
              <Route path="/onboarding" element={<Onboarding />} />
              <Route path="/forgot-password" element={<ForgotPassword />} />
              <Route path="/reset-password" element={<ResetPassword />} />
              <Route path="/ai" element={<AIAssistant />} />
              <Route path="/subscription" element={<Subscription />} />
              <Route path="/change-password" element={<ChangePassword />} />
              <Route path="/profile" element={<Profile />} />
              <Route path="/colleges" element={<Colleges />} />
              <Route path="/colleges/:code" element={<CollegeDetails />} />
              <Route path="/seat-matrix" element={<SeatMatrix />} />
              <Route path="/courses" element={<Cutoffs />} />
              <Route path="/guide" element={<Guide />} />
              <Route path="/about" element={<CollegeOptionsGenerator />} />
              <Route path="/admin" element={<AdminDashboard />} />
              <Route path="/privacy" element={<PrivacyPolicy />} />
              <Route path="/cookies" element={<CookiePolicy />} />
              <Route path="/terms" element={<TermsOfUse />} />
              <Route path="/refund-policy" element={<RefundPolicy />} />
              <Route path="/about-us" element={<AboutUs />} />
              <Route path="/contact" element={<ContactUs />} />
            </Routes>
            <Footer />
            <CookieConsent />
          </div>
        </RouteGuard>
      </AuthProvider>
    </Router>
  );
}
