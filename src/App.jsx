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

    // Set page title dynamically for browser tabs and Analytics tracking
    const titles = {
      '/': 'Home | DiplomaSenior',
      '/login': 'Login | DiplomaSenior',
      '/register': 'Register | DiplomaSenior',
      '/onboarding': 'Onboarding | DiplomaSenior',
      '/forgot-password': 'Forgot Password | DiplomaSenior',
      '/reset-password': 'Reset Password | DiplomaSenior',
      '/ai': 'AI Assistant | DiplomaSenior',
      '/subscription': 'Subscription Plans | DiplomaSenior',
      '/change-password': 'Change Password | DiplomaSenior',
      '/profile': 'My Profile | DiplomaSenior',
      '/colleges': 'Colleges | DiplomaSenior',
      '/seat-matrix': 'Seat Matrix | DiplomaSenior',
      '/courses': 'College Cutoffs | DiplomaSenior',
      '/guide': 'Admission Guide | DiplomaSenior',
      '/about': 'College Option List | DiplomaSenior',
      '/admin': 'Admin Dashboard | DiplomaSenior',
      '/privacy': 'Privacy Policy | DiplomaSenior',
      '/cookies': 'Cookie Policy | DiplomaSenior',
      '/terms': 'Terms of Service | DiplomaSenior',
      '/refund-policy': 'Refund Policy | DiplomaSenior',
      '/about-us': 'About Us | DiplomaSenior',
      '/contact': 'Contact Us | DiplomaSenior'
    };

    let title = titles[pathname];
    if (!title && pathname.startsWith('/colleges/')) {
      title = 'College Details | DiplomaSenior';
    }

    document.title = title || 'DiplomaSenior - DSE Guidance';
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
