import React, { useState, useEffect, useCallback, useRef } from 'react';
import { useAuth } from '../context/AuthContext';
import { fetchWithAuth, getApiUrl } from '../api/client';
import { Link } from 'react-router-dom';
import CoverageConcernCard from '../components/CoverageConcernCard';
import {
  Shield, Upload, FileText, AlertTriangle, CheckCircle, Clock, Trash2,
  Search, MessageSquare, RefreshCw, BookOpen, Heart, DollarSign,
  AlertCircle, ClipboardList, Eye, X, ShieldCheck, Activity, Zap, HelpCircle, Calendar
} from 'lucide-react';

const STATUS_CONFIG = {
  UPLOADED: { label: 'Uploaded', color: 'sky', icon: Upload },
  PROCESSING: { label: 'Analyzing Policy...', color: 'amber', icon: RefreshCw },
  READY: { label: 'Ready', color: 'emerald', icon: CheckCircle },
  FAILED: { label: 'Analysis Failed', color: 'rose', icon: AlertTriangle },
};

const CONFIDENCE_CONFIG = {
  HIGH: { label: 'High Confidence', bg: 'bg-emerald-50 text-emerald-800 border-emerald-200' },
  MEDIUM: { label: 'Medium Confidence', bg: 'bg-amber-50 text-amber-800 border-amber-200' },
  LOW: { label: 'Low Confidence', bg: 'bg-rose-50 text-rose-800 border-rose-200' },
};

const SUGGESTED_QUESTIONS = [
  'Is hospitalization covered under my policy?',
  'What is my room rent limit?',
  'What waiting periods apply to my policy?',
  'Is there a co-pay or deductible?',
  'What are the major exclusions?',
  'What documents do I need for a claim?',
];

export default function InsurancePage() {
  const { getIdToken } = useAuth();
  const [policies, setPolicies] = useState([]);
  const [selectedPolicy, setSelectedPolicy] = useState(null);
  const [analysis, setAnalysis] = useState(null);
  const [loading, setLoading] = useState(true);
  const [uploading, setUploading] = useState(false);
  const [uploadProgress, setUploadProgress] = useState(0);
  const [uploadError, setUploadError] = useState(null);
  const [activeTab, setActiveTab] = useState('overview');
  const [questions, setQuestions] = useState([]);
  const [questionInput, setQuestionInput] = useState('');
  const [askingQuestion, setAskingQuestion] = useState(false);
  const [questionAnswer, setQuestionAnswer] = useState(null);
  const [appointments, setAppointments] = useState([]);
  const [selectedAppointment, setSelectedAppointment] = useState(null);
  const [expandedEvidence, setExpandedEvidence] = useState({});
  const [analysisLoading, setAnalysisLoading] = useState(false);
  const [dragActive, setDragActive] = useState(false);
  const [deleteConfirm, setDeleteConfirm] = useState(null);
  const fileInputRef = useRef(null);

  const loadPolicies = useCallback(async () => {
    try {
      const token = await getIdToken();
      const res = await fetchWithAuth('/insurance/policies', { method: 'GET' }, token);
      if (res.ok) {
        const data = await res.json();
        setPolicies(data);
        if (data.length > 0 && !selectedPolicy) {
          const readyPolicy = data.find(p => p.processingStatus === 'READY') || data[0];
          setSelectedPolicy(readyPolicy);
        } else if (selectedPolicy) {
          const updated = data.find(p => p.id === selectedPolicy.id);
          if (updated) setSelectedPolicy(updated);
        }
      }
    } catch (e) {
      console.error('Error loading policies:', e);
    } finally {
      setLoading(false);
    }
  }, [getIdToken, selectedPolicy]);

  const loadAnalysis = useCallback(async (policyId) => {
    setAnalysisLoading(true);
    try {
      const token = await getIdToken();
      const res = await fetchWithAuth(`/insurance/policies/${policyId}/analysis`, { method: 'GET' }, token);
      if (res.ok) {
        const data = await res.json();
        setAnalysis(data);
      } else {
        setAnalysis(null);
      }
    } catch (e) {
      console.error('Error loading analysis:', e);
      setAnalysis(null);
    } finally {
      setAnalysisLoading(false);
    }
  }, [getIdToken]);

  const loadQuestions = useCallback(async (policyId) => {
    try {
      const token = await getIdToken();
      const res = await fetchWithAuth(`/insurance/policies/${policyId}/questions`, { method: 'GET' }, token);
      if (res.ok) {
        const data = await res.json();
        setQuestions(data);
      }
    } catch (e) {
      console.error('Error loading questions:', e);
    }
  }, [getIdToken]);

  const loadAppointments = useCallback(async () => {
    try {
      const token = await getIdToken();
      const res = await fetchWithAuth('/appointments/my', { method: 'GET' }, token);
      if (res.ok) {
        const data = await res.json();
        setAppointments(data.filter(a => ['SCHEDULED', 'CHECKED_IN', 'IN_QUEUE'].includes(a.status)));
      }
    } catch (e) {
      console.error('Error loading appointments:', e);
    }
  }, [getIdToken]);

  useEffect(() => { loadPolicies(); loadAppointments(); }, []);

  useEffect(() => {
    if (selectedPolicy?.processingStatus === 'READY') {
      loadAnalysis(selectedPolicy.id);
      loadQuestions(selectedPolicy.id);
    }
  }, [selectedPolicy?.id, selectedPolicy?.processingStatus]);

  useEffect(() => {
    const processingPolicies = policies.filter(p => p.processingStatus === 'PROCESSING' || p.processingStatus === 'UPLOADED');
    if (processingPolicies.length === 0) return;
    const interval = setInterval(() => loadPolicies(), 4000);
    return () => clearInterval(interval);
  }, [policies, loadPolicies]);

  const handleUpload = async (file) => {
    if (!file) return;
    if (file.type !== 'application/pdf') {
      setUploadError('Only PDF files are accepted.');
      return;
    }
    if (file.size > 10 * 1024 * 1024) {
      setUploadError('File size must be under 10MB.');
      return;
    }
    if (policies.length >= 5) {
      setUploadError('Maximum 5 policies allowed. Delete an existing policy first.');
      return;
    }

    setUploading(true);
    setUploadError(null);
    setUploadProgress(0);

    const progressInterval = setInterval(() => {
      setUploadProgress(prev => Math.min(prev + 8, 90));
    }, 200);

    try {
      const token = await getIdToken();
      const formData = new FormData();
      formData.append('file', file);

      const res = await fetch(getApiUrl('/api/insurance/policies'), {
        method: 'POST',
        headers: { 'Authorization': `Bearer ${token}` },
        body: formData,
      });

      clearInterval(progressInterval);
      setUploadProgress(100);

      if (res.ok) {
        const data = await res.json();
        setSelectedPolicy(data);
        setActiveTab('overview');
        await loadPolicies();
      } else {
        const err = await res.json().catch(() => ({}));
        setUploadError(err.message || err.error || `Upload failed (${res.status})`);
      }
    } catch (e) {
      clearInterval(progressInterval);
      setUploadError('Upload failed. Please try again.');
    } finally {
      setUploading(false);
      setTimeout(() => setUploadProgress(0), 1500);
    }
  };

  const handleDeletePolicy = async (id) => {
    try {
      const token = await getIdToken();
      const res = await fetchWithAuth(`/insurance/policies/${id}`, { method: 'DELETE' }, token);
      if (res.ok) {
        setPolicies(prev => prev.filter(p => p.id !== id));
        if (selectedPolicy?.id === id) {
          const remaining = policies.filter(p => p.id !== id);
          setSelectedPolicy(remaining[0] || null);
        }
        setDeleteConfirm(null);
      }
    } catch (e) {
      console.error('Delete policy error:', e);
    }
  };

  const handleReprocess = async (id) => {
    try {
      const token = await getIdToken();
      const res = await fetchWithAuth(`/insurance/policies/${id}/reprocess`, { method: 'POST' }, token);
      if (res.ok) {
        await loadPolicies();
      }
    } catch (e) {
      console.error('Reprocess policy error:', e);
    }
  };

  const askQuestion = async () => {
    if (!questionInput.trim() || !selectedPolicy) return;
    setAskingQuestion(true);
    setQuestionAnswer(null);

    try {
      const token = await getIdToken();
      const payload = {
        question: questionInput.trim(),
        appointmentId: selectedAppointment || null
      };

      const res = await fetchWithAuth(`/insurance/policies/${selectedPolicy.id}/questions`, {
        method: 'POST',
        body: JSON.stringify(payload)
      }, token);

      if (res.ok) {
        const data = await res.json();
        setQuestionAnswer(data);
        setQuestionInput('');
        await loadQuestions(selectedPolicy.id);
      }
    } catch (e) {
      console.error('Error asking question:', e);
    } finally {
      setAskingQuestion(false);
    }
  };

  const renderFieldValue = (fieldObj, label, icon) => {
    if (!fieldObj) return null;
    const value = fieldObj.value || fieldObj;
    const evidence = fieldObj.evidence;
    const isNotFound = !value || value === 'NOT FOUND IN DOCUMENT';

    return (
      <div className="py-2.5 border-b border-slate-100 last:border-0 space-y-1">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-1">
          <div className="flex items-center space-x-2 text-xs font-semibold text-slate-700 shrink-0">
            {icon}
            <span>{label}</span>
          </div>
          <span className={`text-xs font-medium leading-relaxed ${isNotFound ? 'text-slate-400 italic' : 'text-slate-900 font-semibold'}`}>
            {isNotFound ? 'Not Specified' : value}
          </span>
        </div>
        {evidence && <EvidenceBadge evidence={evidence} label={label} />}
      </div>
    );
  };

  const EvidenceBadge = ({ evidence, label }) => {
    if (!evidence || (!evidence.page && !evidence.section && !evidence.excerpt)) return null;
    const isExpanded = expandedEvidence[label];

    return (
      <div className="mt-1.5">
        <button
          onClick={() => setExpandedEvidence(prev => ({ ...prev, [label]: !prev[label] }))}
          className="text-[11px] font-medium text-teal-700 hover:text-teal-800 flex items-center space-x-1"
        >
          <Eye className="w-3 h-3" />
          <span>Evidence Citation {evidence.page && `(Page ${evidence.page})`}</span>
        </button>

        {isExpanded && (
          <div className="mt-1.5 p-3 rounded-lg bg-slate-50 border border-slate-200 text-xs text-slate-700 space-y-1">
            {evidence.page && <div><strong className="text-slate-900">Page:</strong> {evidence.page}</div>}
            {evidence.section && <div><strong className="text-slate-900">Section:</strong> {evidence.section}</div>}
            {evidence.excerpt && (
              <div className="italic text-slate-600 border-l-2 border-teal-600 pl-2 mt-1">
                "{evidence.excerpt}"
              </div>
            )}
          </div>
        )}
      </div>
    );
  };

  return (
    <div className="min-h-screen bg-slate-50 text-slate-900 p-4 sm:p-6 lg:p-8 font-sans">
      <div className="max-w-7xl mx-auto space-y-6">
        
        {/* Header Bar */}
        <div className="bg-white border border-slate-200 rounded-xl p-6 shadow-sm flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
          <div>
            <span className="text-xs font-semibold text-teal-700 uppercase tracking-wider">Document Intelligence</span>
            <h1 className="text-2xl font-bold text-slate-900 mt-0.5">Insurance Policy Workspace</h1>
            <p className="text-sm text-slate-600 mt-1">
              Upload your insurance policy to analyze coverage, exclusions, and citations with evidence verification.
            </p>
          </div>

          <button
            onClick={() => fileInputRef.current?.click()}
            className="btn-primary font-bold shadow-sm"
          >
            <Upload className="w-4 h-4" />
            <span>Upload Policy (PDF)</span>
          </button>
          <input
            type="file"
            ref={fileInputRef}
            onChange={(e) => handleUpload(e.target.files[0])}
            accept=".pdf"
            className="hidden"
          />
        </div>

        {/* Upload Error */}
        {uploadError && (
          <div className="p-4 rounded-xl bg-rose-50 border border-rose-200 text-rose-800 text-xs flex items-center justify-between">
            <div className="flex items-center space-x-2 font-medium">
              <AlertCircle className="w-4 h-4 text-rose-600 shrink-0" />
              <span>{uploadError}</span>
            </div>
            <button onClick={() => setUploadError(null)} className="text-rose-600 font-bold">✕</button>
          </div>
        )}

        {/* Main Grid */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
          
          {/* Policy Document List */}
          <div className="lg:col-span-4 space-y-4">
            <div className="bg-white border border-slate-200 rounded-xl p-5 shadow-sm">
              <h3 className="text-sm font-bold text-slate-900 uppercase tracking-wider mb-3">
                Uploaded Policies ({policies.length}/5)
              </h3>

              {loading ? (
                <div className="py-8 text-center text-xs text-slate-400">Loading policy documents...</div>
              ) : policies.length === 0 ? (
                <div className="py-8 text-center space-y-2">
                  <FileText className="w-8 h-8 text-slate-300 mx-auto" />
                  <p className="text-xs font-semibold text-slate-700">No Policies Uploaded</p>
                  <p className="text-[11px] text-slate-500">Upload a PDF policy document to analyze coverage.</p>
                </div>
              ) : (
                <div className="space-y-2">
                  {policies.map((p) => (
                    <div
                      key={p.id}
                      onClick={() => setSelectedPolicy(p)}
                      className={`p-3.5 rounded-lg border cursor-pointer transition-colors flex items-center justify-between text-xs
                        ${selectedPolicy?.id === p.id ? 'bg-teal-50/60 border-teal-600' : 'bg-white border-slate-200 hover:border-slate-300'}`}
                    >
                      <div className="flex items-center space-x-3 min-w-0">
                        <FileText className="w-5 h-5 text-teal-600 shrink-0" />
                        <div className="min-w-0">
                          <div className="font-bold text-slate-900 truncate">{p.originalFileName}</div>
                          <div className="text-[11px] text-slate-500">{p.pageCount || '?'} pages • {p.processingStatus}</div>
                        </div>
                      </div>

                      <button
                        onClick={(e) => { e.stopPropagation(); setDeleteConfirm(p.id); }}
                        className="text-slate-400 hover:text-rose-600 p-1"
                        title="Delete policy"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                  ))}
                </div>
              )}
            </div>

            {/* UPCOMING APPOINTMENTS COVERAGE CHECK */}
            {appointments.length > 0 && (
              <div className="bg-white border border-slate-200 rounded-xl p-5 shadow-sm space-y-3">
                <h3 className="text-sm font-bold text-slate-900 uppercase tracking-wider flex items-center space-x-1.5 border-b border-slate-100 pb-2">
                  <Calendar className="w-4 h-4 text-teal-600" />
                  <span>Upcoming Appointment Coverage</span>
                </h3>
                <div className="space-y-3">
                  {appointments.slice(0, 3).map((apt) => (
                    <div key={apt.id} className="space-y-1.5">
                      <div className="text-xs font-bold text-slate-900">{apt.reason}</div>
                      <CoverageConcernCard appointmentId={apt.id} />
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>

          {/* Policy Detail & Q&A Workspace */}
          <div className="lg:col-span-8 space-y-6">
            {!selectedPolicy ? (
              <div className="bg-white border border-slate-200 rounded-xl p-12 text-center text-slate-600 text-sm">
                Select or upload an insurance policy to view structured coverage analysis.
              </div>
            ) : selectedPolicy.processingStatus === 'PROCESSING' ? (
              <div className="bg-white border border-slate-200 rounded-xl p-12 text-center text-slate-600 text-sm space-y-3">
                <RefreshCw className="w-8 h-8 text-teal-600 animate-spin mx-auto" />
                <h3 className="text-sm font-bold text-slate-900">Analyzing Policy Document</h3>
                <p className="text-sm text-slate-600">Extracting terms, coverage limits, exclusions, and waiting periods...</p>
              </div>
            ) : (
              <div className="bg-white border border-slate-200 rounded-xl p-6 shadow-sm space-y-6">
                
                {/* Policy Title Banner */}
                <div className="flex items-center justify-between border-b border-slate-100 pb-4">
                  <div className="flex items-center space-x-3">
                    <ShieldCheck className="w-6 h-6 text-teal-600" />
                    <div>
                      <h2 className="text-sm font-bold text-slate-900">{analysis?.policy_name?.value || selectedPolicy.originalFileName}</h2>
                      <p className="text-xs text-slate-500">{analysis?.insurer?.value || 'Insurer Policy'}</p>
                    </div>
                  </div>

                  <button
                    onClick={() => handleReprocess(selectedPolicy.id)}
                    className="btn-secondary"
                  >
                    <RefreshCw className="w-3.5 h-3.5" />
                    <span>Re-analyze</span>
                  </button>
                </div>

                {/* Tabs */}
                <div className="flex border-b border-slate-200 space-x-4 text-xs font-bold">
                  <button
                    onClick={() => setActiveTab('overview')}
                    className={`pb-2 transition-colors ${activeTab === 'overview' ? 'border-b-2 border-teal-600 text-teal-700' : 'text-slate-500 hover:text-slate-800'}`}
                  >
                    Policy Overview & Evidence
                  </button>
                  <button
                    onClick={() => setActiveTab('ask')}
                    className={`pb-2 transition-colors ${activeTab === 'ask' ? 'border-b-2 border-teal-600 text-teal-700' : 'text-slate-500 hover:text-slate-800'}`}
                  >
                    Ask Questions
                  </button>
                  <button
                    onClick={() => setActiveTab('history')}
                    className={`pb-2 transition-colors ${activeTab === 'history' ? 'border-b-2 border-teal-600 text-teal-700' : 'text-slate-500 hover:text-slate-800'}`}
                  >
                    Q&A History ({questions.length})
                  </button>
                </div>

                {/* TAB 1: OVERVIEW */}
                {activeTab === 'overview' && (
                  <div className="space-y-6">
                    {analysisLoading ? (
                      <div className="py-8 text-center text-xs text-slate-400">Loading analysis...</div>
                    ) : !analysis ? (
                      <div className="py-8 text-center text-xs text-slate-500">No analysis available.</div>
                    ) : (
                      <>
                        {/* Coverage */}
                        {analysis.coverage && (
                          <div className="space-y-2">
                            <h3 className="text-sm font-bold text-slate-900 uppercase tracking-wider flex items-center space-x-1.5">
                              <Heart className="w-4 h-4 text-teal-600" />
                              <span>Coverage Summary</span>
                            </h3>
                            {renderFieldValue(analysis.coverage.hospitalization, 'Hospitalization', <Activity className="w-3.5 h-3.5" />)}
                            {renderFieldValue(analysis.coverage.day_care, 'Day Care Procedures', <Zap className="w-3.5 h-3.5" />)}
                            {renderFieldValue(analysis.coverage.emergency, 'Emergency / Accident', <AlertCircle className="w-3.5 h-3.5" />)}
                            {renderFieldValue(analysis.coverage.outpatient, 'Outpatient Consultation', <ClipboardList className="w-3.5 h-3.5" />)}
                            {renderFieldValue(analysis.coverage.ambulance, 'Ambulance', <Activity className="w-3.5 h-3.5" />)}
                          </div>
                        )}

                        {/* Financial */}
                        {analysis.financial && (
                          <div className="space-y-2 pt-4 border-t border-slate-100">
                            <h3 className="text-sm font-bold text-slate-900 uppercase tracking-wider flex items-center space-x-1.5">
                              <DollarSign className="w-4 h-4 text-sky-600" />
                              <span>Financial Limits & Co-Pay</span>
                            </h3>
                            {renderFieldValue(analysis.financial.deductible, 'Deductible', <DollarSign className="w-3.5 h-3.5" />)}
                            {renderFieldValue(analysis.financial.copay, 'Co-Pay', <DollarSign className="w-3.5 h-3.5" />)}
                            {renderFieldValue(analysis.financial.room_rent_limit, 'Room Rent Limit', <DollarSign className="w-3.5 h-3.5" />)}
                            {renderFieldValue(analysis.financial.sub_limits, 'Sub-Limits', <DollarSign className="w-3.5 h-3.5" />)}
                          </div>
                        )}
                      </>
                    )}
                  </div>
                )}

                {/* TAB 2: ASK QUESTIONS */}
                {activeTab === 'ask' && (
                  <div className="space-y-4">
                    <div className="flex space-x-2">
                      <input
                        type="text"
                        value={questionInput}
                        onChange={(e) => setQuestionInput(e.target.value)}
                        onKeyDown={(e) => e.key === 'Enter' && askQuestion()}
                        placeholder="Ask a question about your policy terms..."
                        className="flex-1 p-2.5 rounded-lg bg-white border border-slate-300 text-sm text-slate-900 focus:outline-none focus:border-teal-600"
                        disabled={askingQuestion}
                      />
                      <button
                        onClick={askQuestion}
                        disabled={askingQuestion || !questionInput.trim()}
                        className="btn-primary"
                      >
                        {askingQuestion ? 'Searching...' : 'Ask Question'}
                      </button>
                    </div>

                    {/* Suggested Buttons */}
                    <div className="flex flex-wrap gap-1.5">
                      {SUGGESTED_QUESTIONS.map((q, i) => (
                        <button
                          key={i}
                          onClick={() => setQuestionInput(q)}
                          className="px-2.5 py-1 rounded bg-slate-100 hover:bg-slate-200 text-[11px] text-slate-700 transition-colors"
                        >
                          {q}
                        </button>
                      ))}
                    </div>

                    {/* Question Answer Display */}
                    {questionAnswer && (
                      <div className="p-4 rounded-lg bg-slate-50 border border-slate-200 space-y-3">
                        <div className="text-sm font-bold text-slate-900">Answer</div>
                        <p className="text-sm text-slate-800 leading-relaxed whitespace-pre-wrap">
                          {questionAnswer.answer?.answer || questionAnswer.answer}
                        </p>

                        {/* Evidence Sources */}
                        {questionAnswer.answer?.sources?.length > 0 && (
                          <div className="pt-2 border-t border-slate-200 space-y-1.5">
                            <span className="text-[11px] font-bold text-slate-700 block">Evidence Citations</span>
                            {questionAnswer.answer.sources.map((src, i) => (
                              <div key={i} className="p-2 rounded bg-white border border-slate-200 text-xs">
                                <span className="font-bold text-teal-700">Page {src.page || '?'}</span> {src.section && `— ${src.section}`}
                                {src.excerpt && <p className="text-slate-600 italic text-[11px] mt-0.5">"{src.excerpt}"</p>}
                              </div>
                            ))}
                          </div>
                        )}
                      </div>
                    )}
                  </div>
                )}

                {/* TAB 3: HISTORY */}
                {activeTab === 'history' && (
                  <div className="space-y-3 divide-y divide-slate-100">
                    {questions.length === 0 ? (
                      <div className="py-8 text-center text-xs text-slate-500">No questions recorded yet.</div>
                    ) : (
                      questions.map((q, i) => (
                        <div key={q.id || i} className="pt-3 first:pt-0 space-y-1 text-sm">
                          <div className="font-bold text-slate-900">{q.question}</div>
                          <div className="text-slate-700 leading-relaxed">
                            {typeof q.answer === 'object' ? (q.answer?.answer || JSON.stringify(q.answer)) : q.answer}
                          </div>
                        </div>
                      ))
                    )}
                  </div>
                )}

              </div>
            )}
          </div>

        </div>

      </div>
    </div>
  );
}
