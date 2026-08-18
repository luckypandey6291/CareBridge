import React, { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import Footer from '../components/Footer';
import ScrollReveal from '../components/ScrollReveal';
import { 
  Activity, Stethoscope, FileText, MapPin, ShieldCheck, 
  ArrowRight
} from 'lucide-react';
import { MapContainer, TileLayer, Marker, Popup } from 'react-leaflet';
import 'leaflet/dist/leaflet.css';
import L from 'leaflet';

// Fix Leaflet marker icons in React Vite
delete L.Icon.Default.prototype._getIconUrl;
L.Icon.Default.mergeOptions({
  iconRetinaUrl: 'https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.7.1/images/marker-icon-2x.png',
  iconUrl: 'https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.7.1/images/marker-icon.png',
  shadowUrl: 'https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.7.1/images/marker-shadow.png',
});

export default function AboutPage() {
  const [locations, setLocations] = useState([]);
  const [mapError, setMapError] = useState(false);

  useEffect(() => {
    fetch('/api/public/demo-locations')
      .then(res => res.json())
      .then(data => setLocations(data))
      .catch(err => {
        console.error('Failed to fetch demo map locations:', err);
        setMapError(true);
      });
  }, []);

  return (
    <div className="min-h-screen bg-slate-50 text-slate-900 font-sans scroll-smooth">
      
      {/* 1. HERO SECTION */}
      <section className="py-12 sm:py-16 px-4 sm:px-6 lg:px-8 max-w-7xl mx-auto">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 items-center">
          
          {/* LEFT: Product Value */}
          <div className="lg:col-span-7 space-y-5">
            <ScrollReveal delay={0}>
              <div className="inline-flex items-center space-x-2 px-3 py-1 rounded-full bg-teal-50 border border-teal-200 text-teal-800 text-xs font-semibold">
                <ShieldCheck className="w-4 h-4 text-teal-600" />
                <span>Healthcare Operations & Intelligence Platform</span>
              </div>
            </ScrollReveal>

            <ScrollReveal delay={100}>
              <h1 className="text-3xl sm:text-4xl lg:text-5xl font-extrabold tracking-tight text-slate-900 leading-tight">
                Patient Navigation, Clinic Operations & Insurance Intelligence.
              </h1>
            </ScrollReveal>

            <ScrollReveal delay={200}>
              <p className="text-sm sm:text-base text-slate-600 leading-relaxed max-w-2xl">
                CareBridge unifies patient appointment scheduling, clinic waiting room queues, and insurance policy document intelligence into a single clinical workspace.
              </p>
            </ScrollReveal>

            <ScrollReveal delay={300}>
              <div className="pt-2 flex flex-wrap items-center gap-3">
                <Link
                  to="/login"
                  className="btn-primary py-3 px-5 text-sm font-bold shadow-sm hover:shadow-md transition-all duration-300"
                >
                  <span>Launch Healthcare Portal</span>
                  <ArrowRight className="w-4 h-4" />
                </Link>
              </div>
            </ScrollReveal>
          </div>

          {/* RIGHT: Standard Professional Medical Photo (No awkward cut-off) */}
          <div className="lg:col-span-5">
            <ScrollReveal delay={200}>
              <div className="bg-white border border-slate-200 p-2.5 rounded-2xl shadow-sm hover:shadow-md transition-all duration-500 overflow-hidden group">
                <img
                  src="https://images.unsplash.com/photo-1537368910025-700350fe46c7?auto=format&fit=crop&w=1000&q=80"
                  alt="Healthcare provider in clinical setting"
                  className="w-full h-80 sm:h-96 object-cover object-center rounded-xl transition-transform duration-700 group-hover:scale-[1.02]"
                />
                <div className="p-3 text-center">
                  <span className="text-xs text-slate-600 font-semibold tracking-normal">
                    CareBridge Platform — Connecting Patients, Providers & Clinics
                  </span>
                </div>
              </div>
            </ScrollReveal>
          </div>

        </div>
      </section>

      {/* 2. THREE PRODUCT PILLARS (Interactive Scroll Reveal) */}
      <section className="py-16 bg-white border-y border-slate-200 px-4 sm:px-6 lg:px-8">
        <div className="max-w-7xl mx-auto">
          <ScrollReveal>
            <div className="text-center max-w-2xl mx-auto mb-12">
              <span className="text-xs font-bold text-teal-700 uppercase tracking-wider">Core Capabilities</span>
              <h2 className="text-2xl sm:text-3xl font-bold text-slate-900 mt-1">Three Platform Pillars</h2>
              <p className="text-xs text-slate-500 mt-1">Streamlining administrative and clinical operations across the care continuum.</p>
            </div>
          </ScrollReveal>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            
            {/* Pillar 1 */}
            <ScrollReveal delay={100}>
              <div className="p-6 rounded-xl bg-slate-50 border border-slate-200 space-y-3 transition-all duration-300 hover:bg-white hover:shadow-md hover:-translate-y-1">
                <div className="w-10 h-10 rounded-lg bg-teal-100 text-teal-700 flex items-center justify-center font-bold">
                  <Stethoscope className="w-5 h-5" />
                </div>
                <h3 className="text-base font-bold text-slate-900">ClinicFlow</h3>
                <p className="text-xs text-slate-600 leading-relaxed">
                  Deterministic appointment management, patient arrival queueing, provider availability slot calculation, and multi-tenant isolation.
                </p>
              </div>
            </ScrollReveal>

            {/* Pillar 2 */}
            <ScrollReveal delay={250}>
              <div className="p-6 rounded-xl bg-slate-50 border border-slate-200 space-y-3 transition-all duration-300 hover:bg-white hover:shadow-md hover:-translate-y-1">
                <div className="w-10 h-10 rounded-lg bg-sky-100 text-sky-700 flex items-center justify-center font-bold">
                  <FileText className="w-5 h-5" />
                </div>
                <h3 className="text-base font-bold text-slate-900">Insurance Intelligence</h3>
                <p className="text-xs text-slate-600 leading-relaxed">
                  PDF document analysis, pgvector semantic search, and evidence-grounded Q&A with exact page and section citations.
                </p>
              </div>
            </ScrollReveal>

            {/* Pillar 3 */}
            <ScrollReveal delay={400}>
              <div className="p-6 rounded-xl bg-slate-50 border border-slate-200 space-y-3 transition-all duration-300 hover:bg-white hover:shadow-md hover:-translate-y-1">
                <div className="w-10 h-10 rounded-lg bg-emerald-100 text-emerald-700 flex items-center justify-center font-bold">
                  <Activity className="w-5 h-5" />
                </div>
                <h3 className="text-base font-bold text-slate-900">Attendance Intelligence</h3>
                <p className="text-xs text-slate-600 leading-relaxed">
                  Logistic regression model predicting appointment attendance risk, explainable risk factors, and FCM push reminders.
                </p>
              </div>
            </ScrollReveal>

          </div>
        </div>
      </section>

      {/* 3. INTERACTIVE MAP SECTION (Kolkata Demo Clinics) */}
      <section className="py-16 px-4 sm:px-6 lg:px-8 max-w-7xl mx-auto">
        <ScrollReveal>
          <div className="text-center max-w-2xl mx-auto mb-8">
            <span className="text-xs font-bold text-teal-700 uppercase tracking-wider">Kolkata Clinic Network</span>
            <h2 className="text-2xl font-bold text-slate-900 mt-1">CareBridge Partner Clinics</h2>
            <p className="text-xs text-slate-500 mt-1">Interactive OpenStreetMap display of Kolkata demo clinics.</p>
          </div>
        </ScrollReveal>

        <ScrollReveal delay={150}>
          <div className="bg-white rounded-xl border border-slate-200 p-3 shadow-sm hover:shadow-md transition-all duration-300">
            {mapError ? (
              <div className="p-8 text-center text-slate-500 text-xs">
                Locations: Salt Lake, Kolkata | Park Street, Kolkata | Howrah, West Bengal
              </div>
            ) : (
              <div className="h-80 w-full rounded-lg overflow-hidden">
                <MapContainer
                  center={[22.5850, 88.3800]}
                  zoom={11}
                  scrollWheelZoom={false}
                  style={{ height: '100%', width: '100%' }}
                >
                  <TileLayer
                    attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors'
                    url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
                  />
                  {locations.map(loc => (
                    <Marker key={loc.id} position={[loc.latitude, loc.longitude]}>
                      <Popup>
                        <div className="p-1 text-slate-900">
                          <strong className="block text-xs font-bold text-slate-900">{loc.name}</strong>
                          <span className="text-[11px] text-slate-600 block">{loc.city}</span>
                          <p className="text-[10px] text-slate-500 mt-0.5">{loc.description}</p>
                        </div>
                      </Popup>
                    </Marker>
                  ))}
                </MapContainer>
              </div>
            )}
          </div>
        </ScrollReveal>
      </section>

      {/* FOOTER */}
      <Footer />

    </div>
  );
}
