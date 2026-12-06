import React, { useState } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import {
  Droplet,
  Heart,
  User,
  Mail,
  Lock,
  Phone,
  MapPin,
  Scale,
  Ruler,
  AlertCircle,
  ArrowRight,
  ArrowLeft,
  CheckCircle2,
  Sparkles,
  Building2,
} from 'lucide-react';
import toast from 'react-hot-toast';
import axiosClient from '../api/axiosClient.js';
import { useAuth } from '../context/AuthContext.js';
import { calculateBMI, formatBloodGroup } from '../types/index.js';
import Logo from '../components/Logo.js';

export const PatientRegister: React.FC = () => {
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const { login } = useAuth();

  const initialRole = searchParams.get('role')?.toUpperCase() === 'HOSPITAL' ? 'HOSPITAL' : 'PATIENT';
  const [accountType, setAccountType] = useState<'PATIENT' | 'HOSPITAL'>(initialRole);
  const [step, setStep] = useState<1 | 2 | 3>(1);

  // Patient Form State
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [phone, setPhone] = useState('');
  const [gender, setGender] = useState('OTHER');
  const [dob, setDob] = useState('');

  // Hospital Form State
  const [hospitalName, setHospitalName] = useState('');
  const [gstNumber, setGstNumber] = useState('');
  const [hospitalSpecialization, setHospitalSpecialization] = useState('');

  // Health
  const [bloodGroup, setBloodGroup] = useState('O_POS');
  const [weightKg, setWeightKg] = useState('');
  const [heightCm, setHeightCm] = useState('');
  const [allergies, setAllergies] = useState('');
  const [conditions, setConditions] = useState('');

  // Contact
  const [city, setCity] = useState('Pune');
  const [address, setAddress] = useState('');
  const [emergencyContact, setEmergencyContact] = useState('');

  const [error, setError] = useState<string | null>(null);
  const [successMessage, setSuccessMessage] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);

  const bmiData = calculateBMI(Number(weightKg) || null, Number(heightCm) || null);

  const handleNext = (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    if (step === 1) {
      if (!name || !email || !password) {
        setError('Please complete the required personal details.');
        return;
      }
      setStep(2);
    } else if (step === 2) {
      setStep(3);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setSuccessMessage(null);
    setIsSubmitting(true);

    try {
      const payload =
        accountType === 'HOSPITAL'
          ? {
              role: 'HOSPITAL',
              name: hospitalName.trim(),
              fullName: hospitalName.trim(),
              hospitalName: hospitalName.trim(),
              gstNumber: gstNumber.trim(),
              hospitalSpecialization: hospitalSpecialization.trim(),
              email: email.trim(),
              phone: phone.trim(),
              city: city.trim(),
              address: address.trim(),
              password,
            }
          : {
              role: 'PATIENT',
              name,
              fullName: name,
              email,
              password,
              phone,
              bloodGroup,
              gender,
              dob: dob ? new Date(dob).toISOString() : undefined,
              weightKg: weightKg ? Number(weightKg) : undefined,
              heightCm: heightCm ? Number(heightCm) : undefined,
              allergies,
              conditions,
              city,
              address,
              emergencyContact,
            };

      const res = await axiosClient.post<{ success: boolean; token: string; user: any; message?: string }>(
        '/auth/register',
        payload
      );

      if (res.data?.success) {
        const successMsg =
          accountType === 'HOSPITAL'
            ? 'Hospital account created successfully! Redirecting to Staff Login...'
            : 'Account created successfully! Redirecting to login...';
        setSuccessMessage(successMsg);
        toast.success(successMsg, { duration: 3000 });

        setTimeout(() => {
          navigate(accountType === 'HOSPITAL' ? '/staff-login' : '/login', { replace: true });
        }, 1500);
      } else {
        throw new Error(res.data?.message || 'Registration was not successful.');
      }
    } catch (err: any) {
      const errorMsg =
        err.response?.data?.message ||
        err.message ||
        'Registration failed. Please check your information and try again.';
      setError(errorMsg);
      toast.error(errorMsg, { duration: 4000 });
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="min-h-[calc(100vh-4rem)] flex items-center justify-center p-4 sm:p-6 lg:p-8 bg-gradient-to-b from-sky-50 via-mist-50 to-white">
      <div className="w-full max-w-5xl bg-white rounded-3xl shadow-soft-lg border border-sky-100/80 overflow-hidden grid grid-cols-1 lg:grid-cols-12 min-h-[600px]">
        {/* LEFT COLUMN: Presentation Banner */}
        <div className="lg:col-span-5 bg-gradient-to-br from-sky-400 via-sky-500 to-river-700 p-8 sm:p-10 text-white flex flex-col justify-between relative overflow-hidden">
          <div className="absolute -top-12 -right-12 w-56 h-56 bg-white/10 rounded-full blur-2xl pointer-events-none" />

          <div className="relative z-10 space-y-4">
            <div className="inline-flex items-center gap-2 px-3 py-1.5 rounded-full bg-white/15 backdrop-blur-md text-xs font-medium text-white">
              {accountType === 'HOSPITAL' ? (
                <Building2 className="w-3.5 h-3.5 text-amber-200" />
              ) : (
                <Sparkles className="w-3.5 h-3.5 text-amber-200" />
              )}
              <span>{accountType === 'HOSPITAL' ? 'Hospital Partner Onboarding' : 'Patient Onboarding'}</span>
            </div>

            <div className="space-y-2 pt-1">
              <Logo
                size={56}
                titleClassName="!text-white text-xl sm:text-2xl font-heading font-extrabold"
                subtitleClassName="!text-sky-100 text-xs font-semibold"
              />
              <p className="text-sky-100 text-xs font-normal pt-1">
                {accountType === 'HOSPITAL'
                  ? 'Register your hospital facility to receive targeted blood requisitions and list your specialist doctors.'
                  : 'Set up your profile to receive automated wellness telemetry and direct doctor bookings.'}
              </p>
            </div>
          </div>

          {/* Left Pane Summary Card */}
          <div className="relative z-10 my-6 space-y-3">
            {accountType === 'HOSPITAL' ? (
              <div className="p-4 rounded-2xl bg-white/10 backdrop-blur-md border border-white/15 space-y-2 text-xs text-sky-50">
                <div className="font-semibold text-white">Hospital Command Portal Features</div>
                <ul className="space-y-1 text-[11px] text-sky-100">
                  <li>• Accept & fulfill blood requests specific to your hospital</li>
                  <li>• List & manage your hospital specialist doctors</li>
                  <li>• Verified GST & clinical specialization profile</li>
                </ul>
              </div>
            ) : (
              <div className="p-4 rounded-2xl bg-white/10 backdrop-blur-md border border-white/15 space-y-2">
                <div className="flex items-center justify-between text-xs text-sky-100">
                  <span>Body Mass Index (BMI)</span>
                  <span className="font-semibold">{bmiData.bmi ? `${bmiData.bmi} kg/m²` : 'Pending Vitals'}</span>
                </div>
                {bmiData.bmi ? (
                  <div className="flex items-center gap-2 text-xs">
                    <span className="px-2 py-0.5 rounded-full bg-white text-river-700 font-semibold text-[10px]">
                      {bmiData.label}
                    </span>
                    <span className="text-[11px] text-sky-100">Calculated in real-time</span>
                  </div>
                ) : (
                  <p className="text-[11px] text-sky-100/80">
                    Enter your height and weight in Step 2 to compute your health baseline.
                  </p>
                )}
              </div>
            )}
          </div>

          <div className="relative z-10 text-xs text-sky-200">
            <span>Hemocare Management System</span>
          </div>
        </div>

        {/* RIGHT COLUMN: Form with Account Type Switcher */}
        <div className="lg:col-span-7 p-8 sm:p-10 flex flex-col justify-between">
          <div>
            {/* Account Type Toggle */}
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 mb-5 pb-4 border-b border-sky-50">
              <div className="inline-flex rounded-full bg-mist-100 p-1 border border-sky-100 self-start">
                <button
                  type="button"
                  onClick={() => {
                    setAccountType('PATIENT');
                    setError(null);
                  }}
                  className={`inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-full text-xs font-medium transition-calm cursor-pointer ${
                    accountType === 'PATIENT'
                      ? 'bg-white text-river-700 shadow-xs font-semibold'
                      : 'text-ink-600 hover:text-ink-900'
                  }`}
                >
                  <User className="w-3.5 h-3.5" />
                  <span>Patient Account</span>
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setAccountType('HOSPITAL');
                    setError(null);
                  }}
                  className={`inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-full text-xs font-medium transition-calm cursor-pointer ${
                    accountType === 'HOSPITAL'
                      ? 'bg-white text-river-700 shadow-xs font-semibold'
                      : 'text-ink-600 hover:text-ink-900'
                  }`}
                >
                  <Building2 className="w-3.5 h-3.5" />
                  <span>Hospital Account</span>
                </button>
              </div>

              {accountType === 'PATIENT' && (
                <span className="text-xs text-ink-500 font-medium">Step {step} of 3</span>
              )}
            </div>

            {accountType === 'PATIENT' && (
              <div className="flex items-center gap-2 mb-5">
                {[1, 2, 3].map((s) => (
                  <div key={s} className="flex items-center gap-1.5">
                    <div
                      className={`w-7 h-7 rounded-full flex items-center justify-center text-xs font-semibold transition-calm ${
                        step === s
                          ? 'bg-sky-500 text-white shadow-soft'
                          : step > s
                          ? 'bg-mint-300 text-river-800'
                          : 'bg-mist-100 text-ink-400'
                      }`}
                    >
                      {step > s ? '✓' : s}
                    </div>
                    <span className="text-xs font-medium text-ink-600 hidden sm:inline">
                      {s === 1 ? 'Personal' : s === 2 ? 'Health' : 'Contact'}
                    </span>
                    {s < 3 && <div className="w-4 h-0.5 bg-mist-200" />}
                  </div>
                ))}
              </div>
            )}

            {/* Inline Success Alert Banner */}
            {successMessage && (
              <div className="mb-4 p-3.5 rounded-2xl bg-emerald-50 border border-emerald-200 text-emerald-800 text-xs flex items-center gap-2.5 font-medium animate-in fade-in duration-200">
                <CheckCircle2 className="w-5 h-5 text-emerald-600 flex-shrink-0" />
                <span>{successMessage}</span>
              </div>
            )}

            {/* Inline Error Alert Banner */}
            {error && (
              <div className="mb-4 p-3 rounded-card bg-rose-50 border border-rose-100 text-danger text-xs flex items-start gap-2 animate-in fade-in duration-200">
                <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
                <span>{error}</span>
              </div>
            )}

            {/* HOSPITAL REGISTRATION FORM */}
            {accountType === 'HOSPITAL' ? (
              <form onSubmit={handleSubmit} className="space-y-3.5">
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div>
                    <label htmlFor="reg-hosp-name" className="block text-xs font-medium text-ink-700 mb-1">
                      Hospital Name *
                    </label>
                    <input
                      id="reg-hosp-name"
                      type="text"
                      required
                      placeholder="e.g. Sahyadri Super Specialty Hospital"
                      value={hospitalName}
                      onChange={(e) => setHospitalName(e.target.value)}
                      className="w-full p-2.5 bg-mist-50 border border-sky-100 rounded-btn text-xs text-ink-900 focus:outline-none focus:ring-2 focus:ring-sky-400 focus:bg-white"
                    />
                  </div>

                  <div>
                    <label htmlFor="reg-hosp-gst" className="block text-xs font-medium text-ink-700 mb-1">
                      GST Number *
                    </label>
                    <input
                      id="reg-hosp-gst"
                      type="text"
                      required
                      placeholder="e.g. 27AABCS1234F1Z5"
                      value={gstNumber}
                      onChange={(e) => setGstNumber(e.target.value.toUpperCase())}
                      className="w-full p-2.5 bg-mist-50 border border-sky-100 rounded-btn text-xs font-mono text-ink-900 focus:outline-none focus:ring-2 focus:ring-sky-400 focus:bg-white"
                    />
                  </div>

                  <div>
                    <label htmlFor="reg-hosp-email" className="block text-xs font-medium text-ink-700 mb-1">
                      Email Address *
                    </label>
                    <input
                      id="reg-hosp-email"
                      type="email"
                      required
                      placeholder="admin@hospital.org"
                      value={email}
                      onChange={(e) => setEmail(e.target.value)}
                      className="w-full p-2.5 bg-mist-50 border border-sky-100 rounded-btn text-xs text-ink-900 focus:outline-none focus:ring-2 focus:ring-sky-400 focus:bg-white"
                    />
                  </div>

                  <div>
                    <label htmlFor="reg-hosp-phone" className="block text-xs font-medium text-ink-700 mb-1">
                      Contact Number *
                    </label>
                    <input
                      id="reg-hosp-phone"
                      type="tel"
                      required
                      placeholder="+91 98220 11223"
                      value={phone}
                      onChange={(e) => setPhone(e.target.value)}
                      className="w-full p-2.5 bg-mist-50 border border-sky-100 rounded-btn text-xs text-ink-900 focus:outline-none focus:ring-2 focus:ring-sky-400 focus:bg-white"
                    />
                  </div>

                  <div>
                    <label htmlFor="reg-hosp-spec" className="block text-xs font-medium text-ink-700 mb-1">
                      Hospital Specialization *
                    </label>
                    <input
                      id="reg-hosp-spec"
                      type="text"
                      required
                      placeholder="e.g. Multi-Specialty, Hematology & Trauma"
                      value={hospitalSpecialization}
                      onChange={(e) => setHospitalSpecialization(e.target.value)}
                      className="w-full p-2.5 bg-mist-50 border border-sky-100 rounded-btn text-xs text-ink-900 focus:outline-none focus:ring-2 focus:ring-sky-400 focus:bg-white"
                    />
                  </div>

                  <div>
                    <label htmlFor="reg-hosp-city" className="block text-xs font-medium text-ink-700 mb-1">
                      City *
                    </label>
                    <input
                      id="reg-hosp-city"
                      type="text"
                      required
                      placeholder="e.g. Pune"
                      value={city}
                      onChange={(e) => setCity(e.target.value)}
                      className="w-full p-2.5 bg-mist-50 border border-sky-100 rounded-btn text-xs text-ink-900 focus:outline-none focus:ring-2 focus:ring-sky-400 focus:bg-white"
                    />
                  </div>
                </div>

                <div>
                  <label htmlFor="reg-hosp-address" className="block text-xs font-medium text-ink-700 mb-1">
                    Hospital Address *
                  </label>
                  <textarea
                    id="reg-hosp-address"
                    rows={2}
                    required
                    placeholder="Enter complete hospital street address, area, and PIN code..."
                    value={address}
                    onChange={(e) => setAddress(e.target.value)}
                    className="w-full p-2.5 bg-mist-50 border border-sky-100 rounded-btn text-xs text-ink-900 focus:outline-none focus:ring-2 focus:ring-sky-400 focus:bg-white"
                  />
                </div>

                <div>
                  <label htmlFor="reg-hosp-password" className="block text-xs font-medium text-ink-700 mb-1">
                    Portal Password *
                  </label>
                  <input
                    id="reg-hosp-password"
                    type="password"
                    required
                    minLength={6}
                    placeholder="Minimum 6 characters"
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    className="w-full p-2.5 bg-mist-50 border border-sky-100 rounded-btn text-xs text-ink-900 focus:outline-none focus:ring-2 focus:ring-sky-400 focus:bg-white"
                  />
                </div>

                <div className="pt-2 flex justify-end">
                  <button
                    type="submit"
                    disabled={isSubmitting}
                    className="px-6 py-2.5 rounded-btn bg-sky-500 hover:bg-sky-600 text-white font-semibold text-xs shadow-soft hover-lift transition-calm flex items-center gap-1.5 disabled:opacity-50 cursor-pointer"
                  >
                    <CheckCircle2 className="w-3.5 h-3.5" />
                    <span>{isSubmitting ? 'Creating Hospital Account...' : 'Create Hospital Account'}</span>
                  </button>
                </div>
              </form>
            ) : (
            <>
            {/* STEP 1: Personal Details */}
            {step === 1 && (
              <form onSubmit={handleNext} className="space-y-3.5">
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div>
                    <label className="block text-xs font-medium text-ink-700 mb-1">Full Name *</label>
                    <input
                      type="text"
                      required
                      placeholder="e.g. John Doe"
                      value={name}
                      onChange={(e) => setName(e.target.value)}
                      className="w-full p-2.5 bg-mist-50 border border-sky-100 rounded-btn text-xs text-ink-900 focus:outline-none focus:ring-2 focus:ring-sky-400 focus:bg-white"
                    />
                  </div>

                  <div>
                    <label className="block text-xs font-medium text-ink-700 mb-1">Email Address *</label>
                    <input
                      type="email"
                      required
                      placeholder="patient@example.com"
                      value={email}
                      onChange={(e) => setEmail(e.target.value)}
                      className="w-full p-2.5 bg-mist-50 border border-sky-100 rounded-btn text-xs text-ink-900 focus:outline-none focus:ring-2 focus:ring-sky-400 focus:bg-white"
                    />
                  </div>

                  <div>
                    <label className="block text-xs font-medium text-ink-700 mb-1">Password *</label>
                    <input
                      type="password"
                      required
                      placeholder="••••••••"
                      value={password}
                      onChange={(e) => setPassword(e.target.value)}
                      className="w-full p-2.5 bg-mist-50 border border-sky-100 rounded-btn text-xs text-ink-900 focus:outline-none focus:ring-2 focus:ring-sky-400 focus:bg-white"
                    />
                  </div>

                  <div>
                    <label className="block text-xs font-medium text-ink-700 mb-1">Phone Number</label>
                    <input
                      type="tel"
                      placeholder="+91 98765 43210"
                      value={phone}
                      onChange={(e) => setPhone(e.target.value)}
                      className="w-full p-2.5 bg-mist-50 border border-sky-100 rounded-btn text-xs text-ink-900 focus:outline-none focus:ring-2 focus:ring-sky-400 focus:bg-white"
                    />
                  </div>

                  <div>
                    <label className="block text-xs font-medium text-ink-700 mb-1">Gender</label>
                    <select
                      value={gender}
                      onChange={(e) => setGender(e.target.value)}
                      className="w-full p-2.5 bg-mist-50 border border-sky-100 rounded-btn text-xs text-ink-900 focus:outline-none focus:ring-2 focus:ring-sky-400 focus:bg-white"
                    >
                      <option value="MALE">Male</option>
                      <option value="FEMALE">Female</option>
                      <option value="OTHER">Other</option>
                    </select>
                  </div>

                  <div>
                    <label className="block text-xs font-medium text-ink-700 mb-1">Date of Birth</label>
                    <input
                      type="date"
                      value={dob}
                      onChange={(e) => setDob(e.target.value)}
                      className="w-full p-2.5 bg-mist-50 border border-sky-100 rounded-btn text-xs text-ink-900 focus:outline-none focus:ring-2 focus:ring-sky-400 focus:bg-white"
                    />
                  </div>
                </div>

                <div className="pt-4 flex justify-end">
                  <button
                    type="submit"
                    className="px-5 py-2.5 rounded-btn bg-sky-500 hover:bg-sky-600 text-white font-semibold text-xs shadow-soft hover-lift transition-calm flex items-center gap-1.5"
                  >
                    <span>Continue to Health Vitals</span>
                    <ArrowRight className="w-3.5 h-3.5" />
                  </button>
                </div>
              </form>
            )}

            {/* STEP 2: Health Vitals & BMI */}
            {step === 2 && (
              <form onSubmit={handleNext} className="space-y-3.5">
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                  <div>
                    <label className="block text-xs font-medium text-ink-700 mb-1">Blood Group *</label>
                    <select
                      value={bloodGroup}
                      onChange={(e) => setBloodGroup(e.target.value)}
                      className="w-full p-2.5 bg-mist-50 border border-sky-100 rounded-btn text-xs font-semibold text-river-700 focus:outline-none focus:ring-2 focus:ring-sky-400 focus:bg-white"
                    >
                      {['A_POS', 'A_NEG', 'B_POS', 'B_NEG', 'AB_POS', 'AB_NEG', 'O_POS', 'O_NEG'].map((bg) => (
                        <option key={bg} value={bg}>
                          {formatBloodGroup(bg)}
                        </option>
                      ))}
                    </select>
                  </div>

                  <div>
                    <label className="block text-xs font-medium text-ink-700 mb-1">Weight (kg)</label>
                    <input
                      type="number"
                      step="0.1"
                      placeholder="e.g. 70"
                      value={weightKg}
                      onChange={(e) => setWeightKg(e.target.value)}
                      className="w-full p-2.5 bg-mist-50 border border-sky-100 rounded-btn text-xs text-ink-900 focus:outline-none focus:ring-2 focus:ring-sky-400 focus:bg-white"
                    />
                  </div>

                  <div>
                    <label className="block text-xs font-medium text-ink-700 mb-1">Height (cm)</label>
                    <input
                      type="number"
                      placeholder="e.g. 175"
                      value={heightCm}
                      onChange={(e) => setHeightCm(e.target.value)}
                      className="w-full p-2.5 bg-mist-50 border border-sky-100 rounded-btn text-xs text-ink-900 focus:outline-none focus:ring-2 focus:ring-sky-400 focus:bg-white"
                    />
                  </div>
                </div>

                <div>
                  <label className="block text-xs font-medium text-ink-700 mb-1">Known Allergies (Optional)</label>
                  <input
                    type="text"
                    placeholder="e.g. Penicillin, Aspirin, Pollen"
                    value={allergies}
                    onChange={(e) => setAllergies(e.target.value)}
                    className="w-full p-2.5 bg-mist-50 border border-sky-100 rounded-btn text-xs text-ink-900 focus:outline-none focus:ring-2 focus:ring-sky-400 focus:bg-white"
                  />
                </div>

                <div>
                  <label className="block text-xs font-medium text-ink-700 mb-1">Existing Medical Conditions</label>
                  <input
                    type="text"
                    placeholder="e.g. Hypertension, Diabetes"
                    value={conditions}
                    onChange={(e) => setConditions(e.target.value)}
                    className="w-full p-2.5 bg-mist-50 border border-sky-100 rounded-btn text-xs text-ink-900 focus:outline-none focus:ring-2 focus:ring-sky-400 focus:bg-white"
                  />
                </div>

                <div className="pt-4 flex items-center justify-between">
                  <button
                    type="button"
                    onClick={() => setStep(1)}
                    className="px-4 py-2.5 rounded-btn bg-mist-100 hover:bg-mist-200 text-ink-700 text-xs font-medium flex items-center gap-1"
                  >
                    <ArrowLeft className="w-3.5 h-3.5" />
                    <span>Back</span>
                  </button>
                  <button
                    type="submit"
                    className="px-5 py-2.5 rounded-btn bg-sky-500 hover:bg-sky-600 text-white font-semibold text-xs shadow-soft hover-lift transition-calm flex items-center gap-1.5"
                  >
                    <span>Continue to Contact</span>
                    <ArrowRight className="w-3.5 h-3.5" />
                  </button>
                </div>
              </form>
            )}

            {/* STEP 3: Contact Details & Submit */}
            {step === 3 && (
              <form onSubmit={handleSubmit} className="space-y-3.5">
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div>
                    <label className="block text-xs font-medium text-ink-700 mb-1">City</label>
                    <input
                      type="text"
                      placeholder="e.g. Pune"
                      value={city}
                      onChange={(e) => setCity(e.target.value)}
                      className="w-full p-2.5 bg-mist-50 border border-sky-100 rounded-btn text-xs text-ink-900 focus:outline-none focus:ring-2 focus:ring-sky-400 focus:bg-white"
                    />
                  </div>

                  <div>
                    <label className="block text-xs font-medium text-ink-700 mb-1">Emergency Contact Phone</label>
                    <input
                      type="tel"
                      placeholder="+91 98765 43210"
                      value={emergencyContact}
                      onChange={(e) => setEmergencyContact(e.target.value)}
                      className="w-full p-2.5 bg-mist-50 border border-sky-100 rounded-btn text-xs text-ink-900 focus:outline-none focus:ring-2 focus:ring-sky-400 focus:bg-white"
                    />
                  </div>
                </div>

                <div>
                  <label className="block text-xs font-medium text-ink-700 mb-1">Delivery Address</label>
                  <textarea
                    rows={2}
                    placeholder="Enter complete building and street address for medicine delivery..."
                    value={address}
                    onChange={(e) => setAddress(e.target.value)}
                    className="w-full p-2.5 bg-mist-50 border border-sky-100 rounded-btn text-xs text-ink-900 focus:outline-none focus:ring-2 focus:ring-sky-400 focus:bg-white"
                  />
                </div>

                <div className="pt-4 flex items-center justify-between">
                  <button
                    type="button"
                    onClick={() => setStep(2)}
                    className="px-4 py-2.5 rounded-btn bg-mist-100 hover:bg-mist-200 text-ink-700 text-xs font-medium flex items-center gap-1"
                  >
                    <ArrowLeft className="w-3.5 h-3.5" />
                    <span>Back</span>
                  </button>
                  <button
                    type="submit"
                    disabled={isSubmitting}
                    className="px-6 py-2.5 rounded-btn bg-sky-500 hover:bg-sky-600 text-white font-semibold text-xs shadow-soft hover-lift transition-calm flex items-center gap-1.5 disabled:opacity-50"
                  >
                    {isSubmitting ? (
                      <span>Creating Account...</span>
                    ) : (
                      <>
                        <CheckCircle2 className="w-3.5 h-3.5" />
                        <span>Complete Registration</span>
                      </>
                    )}
                  </button>
                </div>
              </form>
            )}
            </>
            )}
          </div>

          <div className="pt-4 border-t border-sky-50 text-center text-xs text-ink-600">
            Already have an account?{' '}
            <Link
              to={accountType === 'HOSPITAL' ? '/staff-login' : '/login'}
              className="font-semibold text-sky-600 hover:text-river-700 hover:underline"
            >
              {accountType === 'HOSPITAL' ? 'Sign in to Staff / Hospital Portal' : 'Sign in to Patient Portal'}
            </Link>
          </div>
        </div>
      </div>
    </div>
  );
};

export default PatientRegister;
