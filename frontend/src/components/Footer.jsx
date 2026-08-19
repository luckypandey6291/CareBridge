import React from 'react';
import { Link } from 'react-router-dom';
import CareBridgeLogo from './CareBridgeLogo';
import { ShieldCheck, Heart, Github } from 'lucide-react';

export default function Footer() {
  return (
    <footer className="bg-white border-t border-slate-200 pt-14 pb-8 text-slate-500 text-sm">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="grid grid-cols-1 md:grid-cols-5 gap-10 pb-12 border-b border-slate-100">
          
          {/* Col 1: Brand & Disclaimer */}
          <div className="md:col-span-2 space-y-4">
            <CareBridgeLogo className="w-8 h-8" showText={true} />
            <p className="text-sm text-slate-500 leading-relaxed max-w-sm">
              CareBridge is a healthcare operations and intelligence platform designed to connect patients, clinic operations, and health insurance comprehension.
            </p>
            <div className="p-3 rounded-xl bg-slate-50 border border-slate-200 text-xs text-slate-500 space-y-1">
              <div className="flex items-center space-x-1.5 font-semibold text-slate-700">
                <ShieldCheck className="w-4 h-4 text-teal-600" />
                <span>Platform Notice</span>
              </div>
              <p className="leading-relaxed">
                CareBridge is a healthcare operations platform. AI-generated insights are supplemental and do not constitute medical or insurance advice.
              </p>
            </div>
          </div>

          {/* Col 2: Platform Links */}
          <div className="space-y-3">
            <h4 className="text-xs font-bold uppercase tracking-wider text-slate-900">Platform</h4>
            <ul className="space-y-2 text-sm">
              <li><Link to="/about" className="hover:text-teal-600 transition-colors">About CareBridge</Link></li>
              <li><Link to="/login" className="hover:text-teal-600 transition-colors">Patient Portal</Link></li>
              <li><Link to="/login" className="hover:text-teal-600 transition-colors">Provider Portal</Link></li>
              <li><Link to="/login" className="hover:text-teal-600 transition-colors">Clinic Admin Portal</Link></li>
            </ul>
          </div>

          {/* Col 3: Product Pillars */}
          <div className="space-y-3">
            <h4 className="text-xs font-bold uppercase tracking-wider text-slate-900">Capabilities</h4>
            <ul className="space-y-2 text-sm text-slate-500">
              <li>ClinicFlow Queue</li>
              <li>Insurance Intelligence</li>
              <li>Attendance Insights</li>
              <li>Coverage Concern Analysis</li>
              <li>Follow-up Tracking</li>
            </ul>
          </div>

          {/* Col 4: Resources & Compliance */}
          <div className="space-y-3">
            <h4 className="text-xs font-bold uppercase tracking-wider text-slate-900">Governance</h4>
            <ul className="space-y-2 text-sm">
              <li className="text-slate-500">Responsible AI Principles</li>
              <li className="text-slate-500">Evidence-Based Citations</li>
              <li className="text-slate-500">Document Grounding</li>
              <li className="flex items-center space-x-1 text-teal-600 hover:underline cursor-pointer">
                <Github className="w-3.5 h-3.5" />
                <span>GitHub Repository</span>
              </li>
            </ul>
          </div>

        </div>

        {/* Bottom Bar */}
        <div className="pt-6 flex flex-col sm:flex-row items-center justify-between text-xs text-slate-400">
          <div className="flex items-center space-x-2">
            <span>&copy; {new Date().getFullYear()} CareBridge. All rights reserved.</span>
            <span>&bull;</span>
            <span className="flex items-center space-x-1">
              <span>Built with</span>
              <Heart className="w-3 h-3 text-rose-500 fill-rose-500" />
              <span>for Healthcare Excellence</span>
            </span>
          </div>
          <div className="mt-4 sm:mt-0 flex items-center space-x-4">
            <span className="hover:text-slate-600 cursor-pointer">Privacy Policy</span>
            <span className="hover:text-slate-600 cursor-pointer">Terms of Service</span>
          </div>
        </div>
      </div>
    </footer>
  );
}
