import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { useToast } from '../components/Toast';
import {
  User,
  Phone,
  Briefcase,
  DollarSign,
  FileText,
  Save,
  ArrowLeft,
  CheckCircle2,
  Grid,
  ChevronDown
} from 'lucide-react';
import api from '../services/api';
import DashboardLayout from '../components/dashboard/DashboardLayout';
import ProfileImageUpload from '../components/ProfileImageUpload';
import { useLanguage } from '../context/LanguageContext';

const WorkerProfileSettings = ({ currentUser, setCurrentUser, theme, toggleTheme }) => {
  const navigate = useNavigate();
  const { toast } = useToast();
  const { t, categoryLabel } = useLanguage();
  const [categories, setCategories] = useState([]);
  const [loading, setLoading] = useState(false);
  const [success, setSuccess] = useState(false);
  const [formData, setFormData] = useState({
    name: '',
    phone: '',
    bio: '',
    skills: '',
    pricePerHour: '',
    category: ''
  });

  useEffect(() => {
    let cancelled = false;
    api.get('/categories')
      .then((res) => {
        if (!cancelled) setCategories(Array.isArray(res.data) ? res.data : []);
      })
      .catch(() => {
        if (!cancelled) setCategories([]);
      });
    return () => {
      cancelled = true;
    };
  }, []);

  useEffect(() => {
    if (!currentUser || currentUser.role !== 'worker') {
      navigate('/login');
      return;
    }

    const request = window.setTimeout(() => {
      setFormData({
        name: currentUser.name || '',
        phone: currentUser.phone || '',
        bio: currentUser.bio || '',
        skills: currentUser.skills ? currentUser.skills.join(', ') : '',
        pricePerHour: currentUser.pricePerHour ?? '',
        category: currentUser.category?._id || currentUser.category || ''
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
      const payload = {
        ...formData,
        skills: formData.skills.split(',').map(s => s.trim()).filter(s => s !== ''),
        pricePerHour: Number(formData.pricePerHour),
        category: formData.category || null
      };

      const res = await api.put(`/workers/${currentUser._id}`, payload);
      const updatedUser = { ...currentUser, ...res.data };
      setCurrentUser(updatedUser);
      localStorage.setItem('servigo_user', JSON.stringify(updatedUser));
      setSuccess(true);
      setTimeout(() => setSuccess(false), 3000);
    } catch (error) {
      toast(error.response?.data?.message || 'Failed to update service listing. Please try again.', 'error');
    } finally {
      setLoading(false);
    }
  };

  return (
    <DashboardLayout user={currentUser} setCurrentUser={setCurrentUser} theme={theme} toggleTheme={toggleTheme}>
      <div className="max-w-4xl mx-auto pb-12">
        <button
          type="button"
          onClick={() => navigate('/worker-dashboard')}
          className="btn-liquid inline-flex items-center gap-2 rounded-full border border-[var(--bento-border)] bg-[var(--bento-surface)] px-4 py-2 text-[10px] font-black uppercase tracking-[0.16em] text-[var(--text-secondary)] hover:text-[var(--text-main)] mb-6"
        >
          <ArrowLeft size={14} />
          {t('backToDashboard')}
        </button>

        <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4 mb-8">
          <div>
            <h1 className="text-3xl sm:text-4xl font-black text-[var(--text-main)] font-poppins tracking-tight mb-1.5">
              {t('serviceListing')} <span className="text-gradient">{t('serviceListingTail')}</span>
            </h1>
            <p className="text-[var(--text-muted)] font-bold text-xs uppercase tracking-[0.14em]">
              {t('serviceListingSub')}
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
          <div className="lg:col-span-2 space-y-6">
            <div className="rounded-[2rem] bg-[var(--bento-surface)] border border-[var(--bento-border)] shadow-[var(--glass-rim),0_20px_50px_rgba(0,0,0,0.28)] p-6 sm:p-8">
              <h2 className="text-sm font-black text-[var(--text-main)] font-poppins uppercase tracking-[0.16em] mb-6 flex items-center gap-2.5">
                <User size={17} className="text-[#b8ff57]" />
                {t('personalDetails')}
              </h2>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
                <div className="space-y-2">
                  <label htmlFor="worker-name" className="text-[10px] font-black text-[var(--text-muted)] uppercase tracking-[0.16em] ml-1">{t('fullName')}</label>
                  <div className="relative group">
                    <User className="absolute left-4 top-1/2 -translate-y-1/2 text-[var(--text-muted)] group-focus-within:text-[#b8ff57] transition-colors pointer-events-none" size={17} />
                    <input
                      id="worker-name"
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
                  <label htmlFor="worker-phone" className="text-[10px] font-black text-[var(--text-muted)] uppercase tracking-[0.16em] ml-1">{t('phoneNumber')}</label>
                  <div className="relative group">
                    <Phone className="absolute left-4 top-1/2 -translate-y-1/2 text-[var(--text-muted)] group-focus-within:text-[#64f4c8] transition-colors pointer-events-none" size={17} />
                    <input
                      id="worker-phone"
                      type="tel"
                      name="phone"
                      autoComplete="tel"
                      value={formData.phone}
                      onChange={handleChange}
                      className="w-full bg-[var(--bento-surface-mid)] border border-[var(--bento-border)] rounded-2xl py-3.5 pl-11 pr-4 text-sm text-[var(--text-main)] font-bold outline-none focus:border-[#b8ff57]/60 focus:ring-2 focus:ring-[#b8ff57]/20 transition-all"
                    />
                  </div>
                </div>
              </div>

              <div className="mt-5 space-y-2">
                <label htmlFor="worker-bio" className="text-[10px] font-black text-[var(--text-muted)] uppercase tracking-[0.16em] ml-1">{t('bioLabel')}</label>
                <div className="relative group">
                  <FileText className="absolute left-4 top-4 text-[var(--text-muted)] group-focus-within:text-[#b8ff57] transition-colors pointer-events-none" size={17} />
                  <textarea
                    id="worker-bio"
                    name="bio"
                    value={formData.bio}
                    onChange={handleChange}
                    rows="4"
                    className="w-full bg-[var(--bento-surface-mid)] border border-[var(--bento-border)] rounded-2xl py-3.5 pl-11 pr-4 text-sm text-[var(--text-main)] font-semibold placeholder:text-[var(--text-muted)] outline-none focus:border-[#b8ff57]/60 focus:ring-2 focus:ring-[#b8ff57]/20 transition-all resize-none"
                    maxLength="1000"
                    placeholder="Tell clients about your experience and expertise..."
                  />
                </div>
              </div>
            </div>

            <div className="rounded-[2rem] bg-[var(--bento-surface)] border border-[var(--bento-border)] shadow-[var(--glass-rim),0_20px_50px_rgba(0,0,0,0.28)] p-6 sm:p-8">
              <h2 className="text-sm font-black text-[var(--text-main)] font-poppins uppercase tracking-[0.16em] mb-6 flex items-center gap-2.5">
                <Briefcase size={17} className="text-[#64f4c8]" />
                {t('serviceDetails')}
              </h2>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
                <div className="space-y-2">
                  <label htmlFor="worker-price" className="text-[10px] font-black text-[var(--text-muted)] uppercase tracking-[0.16em] ml-1">{t('pricePerHourLabel')}</label>
                  <div className="relative group">
                    <DollarSign className="absolute left-4 top-1/2 -translate-y-1/2 text-[var(--text-muted)] group-focus-within:text-[#b8ff57] transition-colors pointer-events-none" size={17} />
                    <input
                      id="worker-price"
                      type="number"
                      name="pricePerHour"
                      value={formData.pricePerHour}
                      onChange={handleChange}
                      className="w-full bg-[var(--bento-surface-mid)] border border-[var(--bento-border)] rounded-2xl py-3.5 pl-11 pr-4 text-sm text-[var(--text-main)] font-bold outline-none focus:border-[#b8ff57]/60 focus:ring-2 focus:ring-[#b8ff57]/20 transition-all"
                      min="0"
                      max="100000"
                      required
                    />
                  </div>
                </div>

                <div className="space-y-2">
                  <label htmlFor="worker-skills" className="text-[10px] font-black text-[var(--text-muted)] uppercase tracking-[0.16em] ml-1">{t('skillsLabel')}</label>
                  <div className="relative group">
                    <Briefcase className="absolute left-4 top-1/2 -translate-y-1/2 text-[var(--text-muted)] group-focus-within:text-[#64f4c8] transition-colors pointer-events-none" size={17} />
                    <input
                      id="worker-skills"
                      type="text"
                      name="skills"
                      value={formData.skills}
                      onChange={handleChange}
                      placeholder="Wiring, Fan Repair, etc."
                      className="w-full bg-[var(--bento-surface-mid)] border border-[var(--bento-border)] rounded-2xl py-3.5 pl-11 pr-4 text-sm text-[var(--text-main)] font-bold placeholder:text-[var(--text-muted)] outline-none focus:border-[#b8ff57]/60 focus:ring-2 focus:ring-[#b8ff57]/20 transition-all"
                    />
                  </div>
                </div>
              </div>

              <div className="mt-5 space-y-2">
                <label htmlFor="worker-category" className="text-[10px] font-black text-[var(--text-muted)] uppercase tracking-[0.16em] ml-1">{t('serviceCategory')}</label>
                <div className="relative group">
                  <Grid className="absolute left-4 top-1/2 -translate-y-1/2 text-[var(--text-muted)] group-focus-within:text-[#64f4c8] transition-colors pointer-events-none" size={17} />
                  <select
                    id="worker-category"
                    name="category"
                    value={formData.category}
                    onChange={handleChange}
                    aria-label={t('serviceCategory')}
                    className="w-full bg-[var(--bento-surface-mid)] border border-[var(--bento-border)] rounded-2xl py-3.5 pl-11 pr-10 text-sm text-[var(--text-main)] font-bold outline-none focus:border-[#b8ff57]/60 focus:ring-2 focus:ring-[#b8ff57]/20 transition-all cursor-pointer appearance-none"
                  >
                    <option value="">{t('selectCategory')}</option>
                    {categories.map((cat) => (
                      <option key={cat._id} value={cat._id}>
                        {categoryLabel(cat)}
                      </option>
                    ))}
                  </select>
                  <ChevronDown className="absolute right-4 top-1/2 -translate-y-1/2 text-[var(--text-muted)] pointer-events-none" size={17} />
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

export default WorkerProfileSettings;
