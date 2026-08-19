import React, { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import Footer from '../components/Footer';
import ScrollReveal from '../components/ScrollReveal';
import { getApiUrl } from '../api/client';
import { 
  Activity, Stethoscope, FileText, MapPin, ShieldCheck, 
  ArrowRight, CheckCircle2, Zap, Heart, Layers, Clock, Users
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
    fetch(getApiUrl('/api/public/demo-locations'))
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
      <section className="pt-12 pb-16 sm:pt-16 sm:pb-24 px-4 sm:px-6 lg:px-8 max-w-7xl mx-auto">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-12 items-center">
          
          {/* LEFT: Hero Content */}
          <div className="lg:col-span-7 space-y-6">
            <ScrollReveal delay={0}>
              <div className="inline-flex items-center space-x-2 px-4 py-1.5 rounded-full bg-teal-50 border border-teal-200 text-teal-800 text-xs font-bold uppercase tracking-wider shadow-2xs">
                <ShieldCheck className="w-4 h-4 text-teal-600" />
                <span>Healthcare Operations Platform</span>
              </div>
            </ScrollReveal>

            <ScrollReveal delay={100}>
              <h1 className="text-4xl sm:text-5xl lg:text-6xl font-extrabold tracking-tight text-slate-900 leading-[1.12]">
                Patient Navigation & Clinical Operations
              </h1>
            </ScrollReveal>

            <ScrollReveal delay={200}>
              <p className="text-lg sm:text-xl text-slate-600 leading-relaxed font-normal max-w-2xl">
                CareBridge unifies patient appointment scheduling, clinic waiting room queues, and health insurance comprehension into one intuitive clinical workspace.
              </p>
            </ScrollReveal>

            <ScrollReveal delay={300}>
              <div className="pt-4 flex flex-wrap items-center gap-4">
                <Link
                  to="/login"
                  className="bg-teal-600 hover:bg-teal-700 text-white font-bold text-base px-7 py-3.5 rounded-xl shadow-md shadow-teal-600/20 hover:shadow-lg transition-all duration-300 flex items-center space-x-2 group"
                >
                  <span>Get Started</span>
                  <ArrowRight className="w-5 h-5 group-hover:translate-x-1 transition-transform" />
                </Link>
                
                <a
                  href="#capabilities"
                  className="bg-white hover:bg-slate-100 text-slate-700 border border-slate-300 font-semibold text-base px-7 py-3.5 rounded-xl shadow-sm transition-all duration-200"
                >
                  Explore Capabilities
                </a>
              </div>
            </ScrollReveal>
          </div>

          {/* RIGHT: Modern Hero Visual Card */}
          <div className="lg:col-span-5">
            <ScrollReveal delay={200}>
              <div className="bg-white border border-slate-200/90 p-3 rounded-2xl shadow-xl shadow-slate-900/5 hover:shadow-2xl transition-all duration-500 overflow-hidden group">
                <img
                  src="https://images.unsplash.com/photo-1537368910025-700350fe46c7?auto=format&fit=crop&w=1000&q=80"
                  alt="Healthcare provider in clinical setting"
                  className="w-full h-80 sm:h-[400px] object-cover object-center rounded-xl transition-transform duration-700 group-hover:scale-[1.02]"
                />
                <div className="p-4 text-center">
                  <span className="text-xs font-bold text-slate-700 uppercase tracking-wider block">
                    CareBridge Enterprise Platform
                  </span>
                  <span className="text-xs text-slate-500 mt-0.5 block">
                    Connecting Patients, Care Teams & Clinic Operations
                  </span>
                </div>
              </div>
            </ScrollReveal>
          </div>

        </div>
      </section>

      {/* 2. THREE PRODUCT PILLARS (Matching 3x2 Grid Style from Reference Screenshot 2) */}
      <section id="capabilities" className="py-20 bg-white border-y border-slate-200/80 px-4 sm:px-6 lg:px-8">
        <div className="max-w-7xl mx-auto space-y-12">
          
          <ScrollReveal>
            <div className="text-center max-w-3xl mx-auto space-y-3">
              <span className="px-3.5 py-1 rounded-full bg-teal-50 border border-teal-200 text-teal-800 text-xs font-bold uppercase tracking-wider inline-block">
                Core Capabilities
              </span>
              <h2 className="text-3xl sm:text-4xl font-extrabold text-slate-900 tracking-tight">
                Designed for Modern Healthcare Operations
              </h2>
              <p className="text-base text-slate-600 leading-relaxed">
                Streamlining administrative workflows and clinical coordination across the care continuum.
              </p>
            </div>
          </ScrollReveal>

          {/* 3-Column Feature Grid (Matching Reference Screenshot 2) */}
          <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
            
            {/* Pillar 1: ClinicFlow */}
            <ScrollReveal delay={100}>
              <div className="bg-white rounded-2xl p-8 border border-slate-200/90 shadow-sm hover:shadow-xl hover:border-teal-200 transition-all duration-300 flex flex-col justify-between group h-full">
                <div>
                  <div className="w-14 h-14 rounded-full bg-teal-50 border border-teal-200/80 text-teal-700 flex items-center justify-center font-bold mb-6 group-hover:bg-teal-600 group-hover:text-white transition-all duration-300 shadow-xs">
                    <Stethoscope className="w-7 h-7" />
                  </div>
                  <h3 className="text-xl font-bold text-slate-900 mb-3 group-hover:text-teal-700 transition-colors">
                    ClinicFlow Workspaces
                  </h3>
                  <p className="text-sm text-slate-600 leading-relaxed">
                    Deterministic appointment booking, patient arrival queue tracking, live provider schedule visibility, and multi-tenant clinic isolation.
                  </p>
                </div>
                <div className="mt-6 pt-4 border-t border-slate-100 flex items-center text-xs font-bold text-teal-600 group-hover:translate-x-1 transition-transform">
                  <span>Learn more about ClinicFlow</span>
                  <ArrowRight className="w-3.5 h-3.5 ml-1" />
                </div>
              </div>
            </ScrollReveal>

            {/* Pillar 2: Insurance Intelligence */}
            <ScrollReveal delay={200}>
              <div className="bg-white rounded-2xl p-8 border border-slate-200/90 shadow-sm hover:shadow-xl hover:border-sky-200 transition-all duration-300 flex flex-col justify-between group h-full">
                <div>
                  <div className="w-14 h-14 rounded-full bg-sky-50 border border-sky-200/80 text-sky-700 flex items-center justify-center font-bold mb-6 group-hover:bg-sky-600 group-hover:text-white transition-all duration-300 shadow-xs">
                    <FileText className="w-7 h-7" />
                  </div>
                  <h3 className="text-xl font-bold text-slate-900 mb-3 group-hover:text-sky-700 transition-colors">
                    Insurance Intelligence
                  </h3>
                  <p className="text-sm text-slate-600 leading-relaxed">
                    PDF policy document parsing, semantic vector retrieval, structured coverage summaries, and evidence-grounded Q&A with section citations.
                  </p>
                </div>
                <div className="mt-6 pt-4 border-t border-slate-100 flex items-center text-xs font-bold text-sky-600 group-hover:translate-x-1 transition-transform">
                  <span>Learn more about Insurance AI</span>
                  <ArrowRight className="w-3.5 h-3.5 ml-1" />
                </div>
              </div>
            </ScrollReveal>

            {/* Pillar 3: Attendance Intelligence */}
            <ScrollReveal delay={300}>
              <div className="bg-white rounded-2xl p-8 border border-slate-200/90 shadow-sm hover:shadow-xl hover:border-emerald-200 transition-all duration-300 flex flex-col justify-between group h-full">
                <div>
                  <div className="w-14 h-14 rounded-full bg-emerald-50 border border-emerald-200/80 text-emerald-700 flex items-center justify-center font-bold mb-6 group-hover:bg-emerald-600 group-hover:text-white transition-all duration-300 shadow-xs">
                    <Activity className="w-7 h-7" />
                  </div>
                  <h3 className="text-xl font-bold text-slate-900 mb-3 group-hover:text-emerald-700 transition-colors">
                    Attendance Insights
                  </h3>
                  <p className="text-sm text-slate-600 leading-relaxed">
                    Probabilistic visit likelihood modeling based on patient history, explainable risk factors, and proactive FCM push reminders.
                  </p>
                </div>
                <div className="mt-6 pt-4 border-t border-slate-100 flex items-center text-xs font-bold text-emerald-600 group-hover:translate-x-1 transition-transform">
                  <span>Learn more about Attendance Insights</span>
                  <ArrowRight className="w-3.5 h-3.5 ml-1" />
                </div>
              </div>
            </ScrollReveal>

          </div>

        </div>
      </section>

      {/* 3. PLATFORM HIGHLIGHTS (Matching Cards from Reference Screenshot 3) */}
      <section className="py-20 px-4 sm:px-6 lg:px-8 max-w-7xl mx-auto space-y-12">
        <ScrollReveal>
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-8 items-center">
            
            {/* Left Card */}
            <div className="bg-white rounded-2xl p-8 border border-slate-200 shadow-sm hover:shadow-md transition-all space-y-6">
              <div className="inline-flex items-center space-x-2 px-3 py-1 rounded-full bg-teal-50 border border-teal-200 text-teal-800 text-xs font-bold uppercase tracking-wider">
                <Users className="w-4 h-4 text-teal-600" />
                <span>Multi-Role Access</span>
              </div>

              <h3 className="text-2xl font-bold text-slate-900">
                Tailored Portals for Every Role
              </h3>

              <div className="space-y-4 text-sm text-slate-600">
                <div className="flex items-start space-x-3">
                  <CheckCircle2 className="w-5 h-5 text-teal-600 shrink-0 mt-0.5" />
                  <div>
                    <strong className="text-slate-900 block">Patient Portal</strong>
                    <span>Book visits, check coverage concerns, view health history, and receive automated reminders.</span>
                  </div>
                </div>

                <div className="flex items-start space-x-3">
                  <CheckCircle2 className="w-5 h-5 text-teal-600 shrink-0 mt-0.5" />
                  <div>
                    <strong className="text-slate-900 block">Provider Workspace</strong>
                    <span>Manage live waiting queue, view daily schedules, conduct visits, and trigger follow-ups.</span>
                  </div>
                </div>

                <div className="flex items-start space-x-3">
                  <CheckCircle2 className="w-5 h-5 text-teal-600 shrink-0 mt-0.5" />
                  <div>
                    <strong className="text-slate-900 block">Clinic Administration</strong>
                    <span>Track clinic-wide throughput, provider workloads, attendance risk summaries, and operational analytics.</span>
                  </div>
                </div>
              </div>
            </div>

            {/* Right Card */}
            <div className="bg-white rounded-2xl p-8 border border-slate-200 shadow-sm hover:shadow-md transition-all space-y-6">
              <div className="inline-flex items-center space-x-2 px-3 py-1 rounded-full bg-sky-50 border border-sky-200 text-sky-800 text-xs font-bold uppercase tracking-wider">
                <Zap className="w-4 h-4 text-sky-600" />
                <span>Responsible Healthcare AI</span>
              </div>

              <h3 className="text-2xl font-bold text-slate-900">
                Grounded Document Intelligence
              </h3>

              <p className="text-sm text-slate-600 leading-relaxed">
                CareBridge employs strict document grounding and safety guardrails. All policy answers are backed by direct page and section excerpts from uploaded insurance policies.
              </p>

              <div className="p-4 rounded-xl bg-slate-50 border border-slate-200 text-xs text-slate-600 space-y-2">
                <div className="font-bold text-slate-900">Safety & Compliance Principles:</div>
                <ul className="list-disc list-inside space-y-1 text-slate-600">
                  <li>No medical diagnostic claims or clinical decision automation</li>
                  <li>Clear disclaimer for AI-interpreted policy coverage</li>
                  <li>Strict tenant data isolation and access boundary controls</li>
                </ul>
              </div>
            </div>

          </div>
        </ScrollReveal>
      </section>

      {/* 4. INTERACTIVE MAP SECTION */}
      <section className="pb-20 px-4 sm:px-6 lg:px-8 max-w-7xl mx-auto">
        <ScrollReveal>
          <div className="text-center max-w-2xl mx-auto mb-8 space-y-2">
            <span className="px-3 py-1 rounded-full bg-teal-50 border border-teal-200 text-teal-800 text-xs font-bold uppercase tracking-wider inline-block">
              Clinic Locations
            </span>
            <h2 className="text-3xl font-bold text-slate-900">Kolkata Clinic Network</h2>
            <p className="text-sm text-slate-500">Illustrative clinic locations across Kolkata.</p>
          </div>
        </ScrollReveal>

        <ScrollReveal delay={150}>
          <div className="bg-white rounded-2xl border border-slate-200/90 p-4 shadow-sm hover:shadow-md transition-all duration-300">
            {mapError ? (
              <div className="p-8 text-center text-slate-500 text-xs">
                Locations: Salt Lake, Kolkata | Park Street, Kolkata | Howrah, West Bengal
              </div>
            ) : (
              <div className="h-96 w-full rounded-xl overflow-hidden">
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
          <p className="text-xs text-slate-400 text-center mt-3">
            Locations shown are illustrative and do not represent confirmed CareBridge partners.
          </p>
        </ScrollReveal>
      </section>

      {/* FOOTER */}
      <Footer />

    </div>
  );
}
