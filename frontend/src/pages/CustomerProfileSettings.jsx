import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { useToast } from '../components/Toast';
import { useLanguage } from '../context/LanguageContext';
import {
  User,
  Phone,
  Save,
  ArrowLeft,
  CheckCircle2,
  MapPin
} from 'lucide-react';
import api from '../services/api';
import DashboardLayout from '../components/dashboard/DashboardLayout';
import ProfileImageUpload from '../components/ProfileImageUpload';

const CustomerProfileSettings = ({ currentUser, setCurrentUser, theme, toggleTheme }) => {
  const navigate = useNavigate();
  const { toast } = useToast();
  const { t } = useLanguage();
  const [loading, setLoading] = useState(false);
  const [success, setSuccess] = useState(false);
  const [formData, setFormData] = useState({
    name: '',
    phone: '',
    address: ''
  });

  useEffect(() => {
    if (!currentUser || currentUser.role !== 'customer') {
      navigate('/login');
      return;
    }

    const request = window.setTimeout(() => {
      setFormData({
        name: currentUser.name || '',
        phone: currentUser.phone || '',
        address: currentUser.address || ''
      });
    }, 0);

    return () => window.clearTimeout(request);
  }, [currentUser, navigate]);

  const handleChange = (e) => {
    setFormData({ ...formData, [e.target.name]: e.target.value });
  };

  const handleImageUploaded = (image) => {
    const updatedUser = {
      ...currentUser,
      photoUrl: image.photoUrl,
      profileImagePublicId: image.profileImagePublicId
    };
    setCurrentUser(updatedUser);
    localStorage.setItem('servigo_user', JSON.stringify(updatedUser));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setLoading(true);
    setSuccess(false);

    try {
      const res = await api.put(`/customers/${currentUser._id}`, formData);
      const updatedUser = { ...currentUser, ...res.data };
      setCurrentUser(updatedUser);
      localStorage.setItem('servigo_user', JSON.stringify(updatedUser));
      setSuccess(true);
      setTimeout(() => setSuccess(false), 3000);
    } catch (error) {
      toast(error.response?.data?.message || 'Failed to update profile. Please try again.', 'error');
    } finally {
      setLoading(false);
    }
  };

  return (
    <DashboardLayout user={currentUser} setCurrentUser={setCurrentUser} theme={theme} toggleTheme={toggleTheme}>
      <div className="max-w-4xl mx-auto pb-12">
        <button
          type="button"
          onClick={() => navigate('/customer-dashboard')}
          className="btn-liquid inline-flex items-center gap-2 rounded-full border border-[var(--bento-border)] bg-[var(--bento-surface)] px-4 py-2 text-[10px] font-black uppercase tracking-[0.16em] text-[var(--text-secondary)] hover:text-[var(--text-main)] mb-6"
        >
          <ArrowLeft size={14} />
          {t('backToDashboard')}
        </button>

        <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4 mb-8">
          <div>
            <h1 className="text-3xl sm:text-4xl font-black text-[var(--text-main)] font-poppins tracking-tight mb-1.5">
              {t('myProfile')} <span className="text-gradient">{t('myProfileTail')}</span>
            </h1>
            <p className="text-[var(--text-muted)] font-bold text-xs uppercase tracking-[0.14em]">
              {t('manageProfileSub')}
            </p>
          </div>

          {success && (
            <div className="inline-flex items-center gap-2.5 bg-[#b8ff57]/10 border border-[#b8ff57]/30 text-[#b8ff57] px-5 py-2.5 rounded-full text-xs font-black uppercase tracking-wider">
              <CheckCircle2 size={16} />
              <span>{t('profileUpdated')}</span>
            </div>
          )}
        </div>

        <form onSubmit={handleSubmit} className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          <div className="lg:col-span-2">
            <div className="rounded-[2rem] bg-[var(--bento-surface)] border border-[var(--bento-border)] shadow-[var(--glass-rim),0_20px_50px_rgba(0,0,0,0.28)] p-6 sm:p-8">
              <h2 className="text-sm font-black text-[var(--text-main)] font-poppins uppercase tracking-[0.16em] mb-6 flex items-center gap-2.5">
                <User size={17} className="text-[#b8ff57]" />
                {t('accountInfo')}
              </h2>

              <div className="space-y-5">
                <div className="space-y-2">
                  <label htmlFor="customer-name" className="text-[10px] font-black text-[var(--text-muted)] uppercase tracking-[0.16em] ml-1">{t('fullName')}</label>
                  <div className="relative group">
                    <User className="absolute left-4 top-1/2 -translate-y-1/2 text-[var(--text-muted)] group-focus-within:text-[#b8ff57] transition-colors pointer-events-none" size={17} />
                    <input
                      id="customer-name"
                      type="text"
                      name="name"
                      autoComplete="name"
                      value={formData.name}
                      onChange={handleChange}
                      className="w-full bg-[var(--bento-surface-mid)] border border-[var(--bento-border)] rounded-2xl py-3.5 pl-11 pr-4 text-sm text-[var(--text-main)] font-bold outline-none focus:border-[#b8ff57]/60 focus:ring-2 focus:ring-[#b8ff57]/20 transition-all"
                      minLength="2"
                      maxLength="80"
                      required
                    />
                  </div>
                </div>

                <div className="space-y-2">
                  <label htmlFor="customer-phone" className="text-[10px] font-black text-[var(--text-muted)] uppercase tracking-[0.16em] ml-1">{t('phoneNumber')}</label>
                  <div className="relative group">
                    <Phone className="absolute left-4 top-1/2 -translate-y-1/2 text-[var(--text-muted)] group-focus-within:text-[#64f4c8] transition-colors pointer-events-none" size={17} />
                    <input
                      id="customer-phone"
                      type="tel"
                      name="phone"
                      autoComplete="tel"
                      value={formData.phone}
                      onChange={handleChange}
                      className="w-full bg-[var(--bento-surface-mid)] border border-[var(--bento-border)] rounded-2xl py-3.5 pl-11 pr-4 text-sm text-[var(--text-main)] font-bold outline-none focus:border-[#b8ff57]/60 focus:ring-2 focus:ring-[#b8ff57]/20 transition-all"
                    />
                  </div>
                </div>

                <div className="space-y-2">
                  <label htmlFor="customer-address" className="text-[10px] font-black text-[var(--text-muted)] uppercase tracking-[0.16em] ml-1">{t('defaultAddress')}</label>
                  <div className="relative group">
                    <MapPin className="absolute left-4 top-1/2 -translate-y-1/2 text-[var(--text-muted)] group-focus-within:text-[#64f4c8] transition-colors pointer-events-none" size={17} />
                    <input
                      id="customer-address"
                      type="text"
                      name="address"
                      autoComplete="street-address"
                      value={formData.address}
                      onChange={handleChange}
                      placeholder="House, Road, Area, City"
                      maxLength="300"
                      className="w-full bg-[var(--bento-surface-mid)] border border-[var(--bento-border)] rounded-2xl py-3.5 pl-11 pr-4 text-sm text-[var(--text-main)] font-bold placeholder:text-[var(--text-muted)] outline-none focus:border-[#b8ff57]/60 focus:ring-2 focus:ring-[#b8ff57]/20 transition-all"
                    />
                  </div>
                </div>
              </div>
            </div>
          </div>

          <div className="space-y-5">
            <div className="rounded-[2rem] bg-[var(--bento-surface)] border border-[var(--bento-border)] shadow-[var(--glass-rim),0_20px_50px_rgba(0,0,0,0.28)] p-6">
              <h2 className="text-sm font-black text-[var(--text-main)] font-poppins uppercase tracking-[0.16em] mb-5">{t('profilePhoto')}</h2>
              <ProfileImageUpload
                currentUser={{ ...currentUser, name: formData.name }}
                onUploaded={handleImageUploaded}
              />
            </div>

            <button
              type="submit"
              disabled={loading}
              className="btn-liquid w-full bg-[var(--bento-alabaster-strong)] text-[var(--bento-ink-dark)] font-black py-4 rounded-full flex items-center justify-center gap-2.5 uppercase tracking-[0.16em] text-xs disabled:opacity-60"
            >
              {loading ? (
                <div className="w-4 h-4 border-2 border-current/25 border-t-current rounded-full animate-spin" />
              ) : (
                <>
                  <Save size={16} />
                  {t('saveChanges')}
                </>
              )}
            </button>
          </div>
        </form>
      </div>
    </DashboardLayout>
  );
};

export default CustomerProfileSettings;
