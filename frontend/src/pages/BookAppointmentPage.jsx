import React, { useState, useEffect } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { fetchWithAuth } from '../api/client';
import {
  Calendar, Clock, Building2, UserCheck, FileText, CheckCircle2,
  AlertCircle, ChevronRight, ChevronLeft, Link as LinkIcon
} from 'lucide-react';

export default function BookAppointmentPage() {
  const { getIdToken } = useAuth();
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();

  const parentAppointmentId = searchParams.get('parentAppointmentId');
  const queryClinicId = searchParams.get('clinicId');
  const queryProviderUserId = searchParams.get('providerUserId');
  const queryPatientUserId = searchParams.get('patientUserId');

  // Wizard Step State (1: Clinic, 2: Provider, 3: Date & Slot, 4: Reason & Review)
  const [step, setStep] = useState(1);

  // Data Collections
  const [clinics, setClinics] = useState([]);
  const [providers, setProviders] = useState([]);
  const [availableSlots, setAvailableSlots] = useState([]);

  // Form State
  const [selectedClinic, setSelectedClinic] = useState(null);
  const [selectedProvider, setSelectedProvider] = useState(null);
  const [selectedDate, setSelectedDate] = useState(
    new Date().toISOString().split('T')[0]
  );
  const [selectedSlot, setSelectedSlot] = useState(null);
  const [reason, setReason] = useState(parentAppointmentId ? 'Follow-up Consultation' : '');

  // Status & Errors
  const [loadingClinics, setLoadingClinics] = useState(false);
  const [loadingProviders, setLoadingProviders] = useState(false);
  const [loadingSlots, setLoadingSlots] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState(null);
  const [success, setSuccess] = useState(false);

  // 1. Fetch Clinics on Mount & Pre-select if queryClinicId
  useEffect(() => {
    async function loadClinics() {
      setLoadingClinics(true);
      try {
        const token = await getIdToken();
        const res = await fetchWithAuth('/clinics', { method: 'GET' }, token);
        if (res.ok) {
          const data = await res.json();
          setClinics(data);
          if (queryClinicId) {
            const found = data.find(c => c.id === queryClinicId);
            if (found) setSelectedClinic(found);
          } else if (data.length === 1) {
            setSelectedClinic(data[0]);
          }
        }
      } catch (err) {
        console.error('Failed to load clinics:', err);
        setError('Could not load healthcare clinics.');
      } finally {
        setLoadingClinics(false);
      }
    }
    loadClinics();
  }, [getIdToken, queryClinicId]);

  // 2. Fetch Providers when Clinic is Selected & Pre-select if queryProviderUserId
  useEffect(() => {
    if (!selectedClinic) {
      setProviders([]);
      setSelectedProvider(null);
      return;
    }

    async function loadProviders() {
      setLoadingProviders(true);
      try {
        const token = await getIdToken();
        const res = await fetchWithAuth(`/clinics/${selectedClinic.id}/providers`, { method: 'GET' }, token);
        if (res.ok) {
          const data = await res.json();
          setProviders(data);
          if (queryProviderUserId) {
            const found = data.find(p => p.userId === queryProviderUserId);
            if (found) setSelectedProvider(found);
          }
        }
      } catch (err) {
        console.error('Failed to load providers:', err);
        setError('Could not load healthcare providers for this clinic.');
      } finally {
        setLoadingProviders(false);
      }
    }
    loadProviders();
  }, [selectedClinic, getIdToken, queryProviderUserId]);

  // 3. Fetch Available Slots when Date & Provider are Selected
  useEffect(() => {
    if (!selectedClinic || !selectedProvider || !selectedDate) {
      setAvailableSlots([]);
      setSelectedSlot(null);
      return;
    }

    async function loadSlots() {
      setLoadingSlots(true);
      setSelectedSlot(null);
      try {
        const token = await getIdToken();
        const res = await fetchWithAuth(
          `/appointments/availability?clinicId=${selectedClinic.id}&providerUserId=${selectedProvider.userId}&date=${selectedDate}`,
          { method: 'GET' },
          token
        );
        if (res.ok) {
          const data = await res.json();
          setAvailableSlots(data);
        }
      } catch (err) {
        console.error('Failed to load available slots:', err);
        setError('Could not load appointment slots for selected date.');
      } finally {
        setLoadingSlots(false);
      }
    }
    loadSlots();
  }, [selectedClinic, selectedProvider, selectedDate, getIdToken]);

  // Handle Form Submission (Confirm Booking)
  const handleConfirmBooking = async () => {
    if (!selectedClinic || !selectedProvider || !selectedSlot) {
      setError('Please select a clinic, provider, and available time slot.');
      return;
    }

    setSubmitting(true);
    setError(null);

    try {
      const token = await getIdToken();
      const payload = {
        clinicId: selectedClinic.id,
        providerUserId: selectedProvider.userId,
        patientUserId: queryPatientUserId || null,
        scheduledStart: selectedSlot.scheduledStart,
        scheduledEnd: selectedSlot.scheduledEnd,
        reason: reason.trim() || (parentAppointmentId ? 'Follow-up Consultation' : 'General Consultation'),
        parentAppointmentId: parentAppointmentId || null,
      };

      const res = await fetchWithAuth('/appointments', {
        method: 'POST',
        body: JSON.stringify(payload),
      }, token);

      if (res.ok) {
        setSuccess(true);
        setTimeout(() => {
          navigate('/clinicflow');
        }, 1500);
      } else {
        const text = await res.text();
        let msg = 'Failed to book appointment.';
        try {
          const data = JSON.parse(text);
          msg = data.message || data.error || msg;
        } catch {
          if (text) msg = text;
        }

        if (res.status === 409) {
          msg = 'This slot was just booked. Please select another available time.';
          if (selectedClinic && selectedProvider && selectedDate) {
            const slotsRes = await fetchWithAuth(
              `/appointments/availability?clinicId=${selectedClinic.id}&providerUserId=${selectedProvider.userId}&date=${selectedDate}`,
              { method: 'GET' },
              token
            );
            if (slotsRes.ok) {
              setAvailableSlots(await slotsRes.json());
            }
          }
        }
        setError(msg);
      }
    } catch (err) {
      console.error('Booking error:', err);
      setError('An error occurred while booking. Please try again.');
    } finally {
      setSubmitting(false);
    }
  };

  const todayStr = new Date().toISOString().split('T')[0];

  return (
    <div className="min-h-screen bg-slate-50 text-slate-900 p-4 sm:p-6 lg:p-8">
      <div className="max-w-4xl mx-auto space-y-6">
        
        {/* Page Title */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-slate-200 pb-5">
          <div>
            <span className="text-xs font-semibold text-teal-700 uppercase tracking-wider">Patient Self-Service</span>
            <h1 className="text-2xl font-bold text-slate-900 mt-0.5">
              {parentAppointmentId ? 'Schedule Follow-up Appointment' : 'Book an Appointment'}
            </h1>
            <p className="text-xs text-slate-500 mt-1">Select clinic, doctor, date, and time slot to confirm your appointment.</p>
          </div>
        </div>

        {/* Follow-up Linking Banner */}
        {parentAppointmentId && (
          <div className="p-4 rounded-xl bg-teal-50 border border-teal-200 text-teal-900 text-xs flex items-center space-x-3">
            <LinkIcon className="w-5 h-5 text-teal-600 shrink-0" />
            <div>
              <span className="font-bold">Follow-up Appointment</span>
              <p className="text-teal-800 text-[11px] mt-0.5">
                This new appointment will be linked to your prior visit as requested by your healthcare provider.
              </p>
            </div>
          </div>
        )}

        {/* Success Alert */}
        {success && (
          <div className="p-4 rounded-xl bg-emerald-50 border border-emerald-200 flex items-center space-x-3 text-emerald-900">
            <CheckCircle2 className="w-6 h-6 text-emerald-600 shrink-0" />
            <div>
              <h3 className="text-xs font-bold">Appointment Confirmed!</h3>
              <p className="text-xs text-emerald-700">Your appointment has been scheduled successfully. Redirecting to your appointments...</p>
            </div>
          </div>
        )}

        {/* Error Alert */}
        {error && (
          <div className="p-4 rounded-xl bg-rose-50 border border-rose-200 flex items-start space-x-3 text-rose-800 text-xs">
            <AlertCircle className="w-4 h-4 shrink-0 mt-0.5 text-rose-600" />
            <div className="flex-1">{error}</div>
            <button onClick={() => setError(null)} className="text-rose-600 font-bold">✕</button>
          </div>
        )}

        {/* Stepper Navigation Indicator */}
        <div className="grid grid-cols-4 gap-2 text-center">
          {[
            { num: 1, label: 'Clinic' },
            { num: 2, label: 'Provider' },
            { num: 3, label: 'Date & Slot' },
            { num: 4, label: 'Review & Confirm' },
          ].map((s) => (
            <button
              key={s.num}
              onClick={() => step > s.num && setStep(s.num)}
              disabled={s.num > step}
              className={`p-3 rounded-lg border text-xs font-semibold transition-all flex flex-col items-center justify-center space-y-0.5
                ${step === s.num
                  ? 'bg-teal-50 border-teal-600 text-teal-800 font-bold shadow-sm'
                  : step > s.num
                  ? 'bg-white border-slate-200 text-slate-700 cursor-pointer hover:bg-slate-50'
                  : 'bg-slate-100 border-slate-200 text-slate-400 cursor-not-allowed'}`}
            >
              <div className="flex items-center justify-center w-5 h-5 rounded-full border border-current text-[10px]">
                {s.num}
              </div>
              <span className="hidden sm:inline truncate">{s.label}</span>
            </button>
          ))}
        </div>

        {/* ═══ STEP 1: Select Clinic ═══ */}
        {step === 1 && (
          <div className="bg-white border border-slate-200 rounded-xl p-6 shadow-sm space-y-6">
            <div className="flex items-center space-x-3 border-b border-slate-100 pb-4">
              <Building2 className="w-5 h-5 text-teal-600" />
              <h2 className="text-sm font-bold text-slate-900">Step 1: Select Healthcare Clinic</h2>
            </div>

            {loadingClinics ? (
              <div className="py-12 text-center text-xs text-slate-400">Loading Healthcare Clinics...</div>
            ) : clinics.length === 0 ? (
              <div className="py-12 text-center text-xs text-slate-500">No active clinics available.</div>
            ) : (
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                {clinics.map((clinic) => (
                  <div
                    key={clinic.id}
                    onClick={() => setSelectedClinic(clinic)}
                    className={`p-4 rounded-xl border cursor-pointer transition-all flex items-start space-x-3.5
                      ${selectedClinic?.id === clinic.id
                        ? 'bg-teal-50/50 border-teal-600 shadow-sm'
                        : 'bg-white border-slate-200 hover:border-slate-300'}`}
                  >
                    <div className={`p-2.5 rounded-lg ${selectedClinic?.id === clinic.id ? 'bg-teal-600 text-white' : 'bg-slate-100 text-slate-600'}`}>
                      <Building2 className="w-5 h-5" />
                    </div>
                    <div className="flex-1 min-w-0">
                      <h3 className="text-xs font-bold text-slate-900 truncate">{clinic.name}</h3>
                      <p className="text-[11px] text-slate-500 mt-0.5">{clinic.address || 'Kolkata, West Bengal'}</p>
                      <span className="inline-block mt-2 px-2 py-0.5 rounded bg-slate-100 text-[10px] text-slate-600 font-medium border border-slate-200">
                        Active Health Partner
                      </span>
                    </div>
                  </div>
                ))}
              </div>
            )}

            <div className="flex justify-end pt-4 border-t border-slate-100">
              <button
                disabled={!selectedClinic}
                onClick={() => setStep(2)}
                className="btn-primary"
              >
                <span>Continue to Provider</span>
                <ChevronRight className="w-4 h-4" />
              </button>
            </div>
          </div>
        )}

        {/* ═══ STEP 2: Select Provider ═══ */}
        {step === 2 && (
          <div className="bg-white border border-slate-200 rounded-xl p-6 shadow-sm space-y-6">
            <div className="flex items-center justify-between border-b border-slate-100 pb-4">
              <div className="flex items-center space-x-3">
                <UserCheck className="w-5 h-5 text-teal-600" />
                <h2 className="text-sm font-bold text-slate-900">Step 2: Select Doctor / Provider</h2>
              </div>
              <span className="text-xs text-slate-500 font-medium">{selectedClinic?.name}</span>
            </div>

            {loadingProviders ? (
              <div className="py-12 text-center text-xs text-slate-400">Loading Doctors...</div>
            ) : providers.length === 0 ? (
              <div className="py-12 text-center text-xs text-slate-500">No available doctors found for this clinic.</div>
            ) : (
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                {providers.map((prov) => (
                  <div
                    key={prov.userId}
                    onClick={() => setSelectedProvider(prov)}
                    className={`p-4 rounded-xl border cursor-pointer transition-all flex items-start space-x-3.5
                      ${selectedProvider?.userId === prov.userId
                        ? 'bg-teal-50/50 border-teal-600 shadow-sm'
                        : 'bg-white border-slate-200 hover:border-slate-300'}`}
                  >
                    <div className={`p-2.5 rounded-lg ${selectedProvider?.userId === prov.userId ? 'bg-teal-600 text-white' : 'bg-slate-100 text-slate-600'}`}>
                      <UserCheck className="w-5 h-5" />
                    </div>
                    <div className="flex-1 min-w-0">
                      <h3 className="text-xs font-bold text-slate-900 truncate">{prov.name}</h3>
                      <p className="text-[11px] text-slate-500 mt-0.5">{prov.email}</p>
                      <span className="inline-block mt-2 px-2 py-0.5 rounded bg-sky-50 text-[10px] text-sky-700 font-medium border border-sky-200">
                        General Practitioner / Specialist
                      </span>
                    </div>
                  </div>
                ))}
              </div>
            )}

            <div className="flex justify-between pt-4 border-t border-slate-100">
              <button
                onClick={() => setStep(1)}
                className="btn-secondary"
              >
                <ChevronLeft className="w-4 h-4" />
                <span>Back</span>
              </button>
              <button
                disabled={!selectedProvider}
                onClick={() => setStep(3)}
                className="btn-primary"
              >
                <span>Continue to Date & Slot</span>
                <ChevronRight className="w-4 h-4" />
              </button>
            </div>
          </div>
        )}

        {/* ═══ STEP 3: Select Date & Slot ═══ */}
        {step === 3 && (
          <div className="bg-white border border-slate-200 rounded-xl p-6 shadow-sm space-y-6">
            <div className="flex items-center justify-between border-b border-slate-100 pb-4">
              <div className="flex items-center space-x-3">
                <Clock className="w-5 h-5 text-teal-600" />
                <h2 className="text-sm font-bold text-slate-900">Step 3: Select Date & Time Slot</h2>
              </div>
              <span className="text-xs text-teal-700 font-medium">{selectedProvider?.name}</span>
            </div>

            {/* Date Input */}
            <div className="space-y-1.5">
              <label className="text-xs font-semibold text-slate-700 block">Appointment Date</label>
              <input
                type="date"
                min={todayStr}
                value={selectedDate}
                onChange={(e) => setSelectedDate(e.target.value)}
                className="w-full sm:w-64 p-2.5 rounded-lg bg-white border border-slate-300 text-slate-900 text-xs font-medium focus:outline-none focus:border-teal-600"
              />
            </div>

            {/* Time Slot Picker Grid */}
            <div className="space-y-2">
              <label className="text-xs font-semibold text-slate-700 block">Available Time Slots (30 Mins)</label>
              
              {loadingSlots ? (
                <div className="py-8 text-center text-xs text-slate-400">Loading Available Slots...</div>
              ) : availableSlots.length === 0 ? (
                <div className="py-8 text-center text-xs text-slate-500">No available slots for this date. Please pick another date.</div>
              ) : (
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
                  {availableSlots.map((slot, i) => (
                    <button
                      key={i}
                      disabled={!slot.available}
                      onClick={() => setSelectedSlot(slot)}
                      className={`p-2.5 rounded-lg text-xs font-bold border transition-colors text-center flex flex-col items-center justify-center space-y-0.5
                        ${selectedSlot?.scheduledStart === slot.scheduledStart
                          ? 'bg-teal-600 text-white border-teal-700 shadow-sm'
                          : slot.available
                          ? 'bg-white border-slate-200 text-slate-800 hover:border-teal-600 hover:bg-teal-50'
                          : 'bg-slate-100 border-slate-200 text-slate-400 cursor-not-allowed opacity-50'}`}
                    >
                      <span>{slot.formattedTime}</span>
                      <span className="text-[10px] font-normal">
                        {slot.available ? 'Available' : 'Booked'}
                      </span>
                    </button>
                  ))}
                </div>
              )}
            </div>

            <div className="flex justify-between pt-4 border-t border-slate-100">
              <button
                onClick={() => setStep(2)}
                className="btn-secondary"
              >
                <ChevronLeft className="w-4 h-4" />
                <span>Back</span>
              </button>
              <button
                disabled={!selectedSlot}
                onClick={() => setStep(4)}
                className="btn-primary"
              >
                <span>Review & Confirm</span>
                <ChevronRight className="w-4 h-4" />
              </button>
            </div>
          </div>
        )}

        {/* ═══ STEP 4: Reason & Review ═══ */}
        {step === 4 && (
          <div className="bg-white border border-slate-200 rounded-xl p-6 shadow-sm space-y-6">
            <div className="flex items-center space-x-3 border-b border-slate-100 pb-4">
              <FileText className="w-5 h-5 text-teal-600" />
              <h2 className="text-sm font-bold text-slate-900">Step 4: Reason for Visit & Review</h2>
            </div>

            <div className="space-y-1.5">
              <label className="text-xs font-semibold text-slate-700 block">Reason for Visit (Optional)</label>
              <input
                type="text"
                placeholder="e.g. Annual Checkup, Consultation..."
                value={reason}
                onChange={(e) => setReason(e.target.value)}
                className="w-full p-2.5 rounded-lg bg-white border border-slate-300 text-slate-900 text-xs font-medium focus:outline-none focus:border-teal-600"
              />
            </div>

            {/* Summary Review Box */}
            <div className="p-4 rounded-xl bg-slate-50 border border-slate-200 space-y-3 text-xs">
              <h3 className="font-bold text-slate-900 border-b border-slate-200 pb-2">Appointment Summary</h3>
              <div className="grid grid-cols-2 gap-2 text-slate-700">
                <div><span className="text-slate-500 block text-[11px]">Clinic</span><strong>{selectedClinic?.name}</strong></div>
                <div><span className="text-slate-500 block text-[11px]">Doctor</span><strong>{selectedProvider?.name}</strong></div>
                <div><span className="text-slate-500 block text-[11px]">Date</span><strong>{selectedDate}</strong></div>
                <div><span className="text-slate-500 block text-[11px]">Time Slot</span><strong>{selectedSlot?.formattedTime}</strong></div>
              </div>
            </div>

            <div className="flex justify-between pt-4 border-t border-slate-100">
              <button
                onClick={() => setStep(3)}
                className="btn-secondary"
              >
                <ChevronLeft className="w-4 h-4" />
                <span>Back</span>
              </button>
              <button
                disabled={submitting}
                onClick={handleConfirmBooking}
                className="btn-primary font-bold shadow-sm"
              >
                {submitting ? 'Confirming...' : 'Confirm Appointment'}
              </button>
            </div>
          </div>
        )}

      </div>
    </div>
  );
}
