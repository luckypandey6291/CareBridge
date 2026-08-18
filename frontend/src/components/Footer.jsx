import React from 'react';
import { Link } from 'react-router-dom';
import CareBridgeLogo from './CareBridgeLogo';
import { ShieldCheck, Heart, Github, ExternalLink } from 'lucide-react';

export default function Footer() {
  return (
    <footer className="bg-slate-950 border-t border-slate-800/80 pt-14 pb-8 text-slate-400 text-sm">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="grid grid-cols-1 md:grid-cols-5 gap-10 pb-12 border-b border-slate-900">
          
          {/* Col 1: Brand & Disclaimer */}
          <div className="md:col-span-2 space-y-4">
            <CareBridgeLogo className="w-8 h-8" showText={true} />
            <p className="text-xs text-slate-400 leading-relaxed max-w-sm">
              CareBridge AI is an administrative healthcare navigation and clinic intelligence platform designed to bridge patients, clinic operations, and health insurance comprehension.
            </p>
            <div className="p-3 rounded-xl bg-slate-900/90 border border-slate-800/80 text-[11px] text-slate-400 space-y-1">
              <div className="flex items-center space-x-1.5 font-semibold text-slate-300">
                <ShieldCheck className="w-4 h-4 text-sky-400" />
                <span>Hackathon MVP Disclaimer</span>
              </div>
              <p className="leading-tight">
                Demonstration platform created for hackathon submission. Not intended for direct medical diagnostics or clinical decision-making.
              </p>
            </div>
          </div>

          {/* Col 2: Platform Links */}
          <div className="space-y-3">
            <h4 className="text-xs font-bold uppercase tracking-wider text-slate-200">Platform</h4>
            <ul className="space-y-2 text-xs">
              <li><Link to="/about" className="hover:text-sky-400 transition-colors">About CareBridge</Link></li>
              <li><Link to="/login" className="hover:text-sky-400 transition-colors">Patient Portal</Link></li>
              <li><Link to="/login" className="hover:text-sky-400 transition-colors">Provider Portal</Link></li>
              <li><Link to="/login" className="hover:text-sky-400 transition-colors">Clinic Admin Portal</Link></li>
              <li><a href="#roadmap" className="hover:text-sky-400 transition-colors">Future Roadmap</a></li>
            </ul>
          </div>

          {/* Col 3: Product Pillars */}
          <div className="space-y-3">
            <h4 className="text-xs font-bold uppercase tracking-wider text-slate-200">Capabilities</h4>
            <ul className="space-y-2 text-xs">
              <li className="text-slate-400">Patient Intelligence</li>
              <li className="text-slate-400">ClinicFlow Queue</li>
              <li className="text-slate-400">CareGap Detection</li>
              <li className="text-slate-400">Insurance AI Parser</li>
              <li className="text-slate-400">FCM Push Center</li>
            </ul>
          </div>

          {/* Col 4: Resources & Compliance */}
          <div className="space-y-3">
            <h4 className="text-xs font-bold uppercase tracking-wider text-slate-200">Governance</h4>
            <ul className="space-y-2 text-xs">
              <li className="flex items-center space-x-1 hover:text-sky-400 cursor-pointer">
                <span>Responsible AI Principles</span>
              </li>
              <li className="text-slate-400">HIPAA Guidelines (Target)</li>
              <li className="text-slate-400">Evidence Citations</li>
              <li className="text-slate-400">Document Grounding</li>
              <li className="flex items-center space-x-1 text-sky-400 hover:underline">
                <Github className="w-3.5 h-3.5" />
                <span>GitHub Repository</span>
              </li>
            </ul>
          </div>

        </div>

        {/* Bottom Bar */}
        <div className="pt-6 flex flex-col sm:flex-row items-center justify-between text-xs text-slate-400">
          <div className="flex items-center space-x-2">
            <span>© {new Date().getFullYear()} CareBridge AI. All rights reserved.</span>
            <span>•</span>
            <span className="flex items-center space-x-1 text-slate-400">
              <span>Built with</span>
              <Heart className="w-3 h-3 text-rose-500 fill-rose-500" />
              <span>for Healthcare Excellence</span>
            </span>
          </div>
          <div className="mt-4 sm:mt-0 flex items-center space-x-4">
            <span className="hover:text-slate-300 cursor-pointer">Privacy Policy</span>
            <span className="hover:text-slate-300 cursor-pointer">Terms of Service</span>
            <span className="hover:text-slate-300 cursor-pointer">System Status</span>
          </div>
        </div>
      </div>
    </footer>
  );
}
