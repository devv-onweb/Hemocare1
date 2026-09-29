import React, { useState, useEffect } from 'react';
import {
  FileText,
  Upload,
  Sparkles,
  AlertTriangle,
  CheckCircle2,
  AlertCircle,
  FileCheck,
  TrendingUp,
  Download,
  Trash2,
  Clock,
  ChevronDown,
  ChevronUp,
} from 'lucide-react';
import toast from 'react-hot-toast';
import axiosClient from '../../api/axiosClient.js';
import { Report } from '../../types/index.js';

export const PatientReports: React.FC = () => {
  const [reports, setReports] = useState<Report[]>([]);
  const [loading, setLoading] = useState<boolean>(true);
  const [uploading, setUploading] = useState<boolean>(false);
  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [reportTitle, setReportTitle] = useState<string>('');
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);
  const [expandedReportId, setExpandedReportId] = useState<string | null>(null);

  useEffect(() => {
    fetchReports();
  }, []);

  const fetchReports = async () => {
    try {
      setLoading(true);
      const res = await axiosClient.get<{ success: boolean; reports: Report[] }>('/patient/reports');
      if (res.data?.success) {
        setReports(res.data.reports || []);
      }
    } catch {
      try {
        const res = await axiosClient.get<{ success: boolean; reports: Report[] }>('/user/reports');
        if (res.data?.success) {
          setReports(res.data.reports || []);
        }
      } catch {}
    } finally {
      setLoading(false);
    }
  };

  const handleFileSelect = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files && e.target.files[0]) {
      const file = e.target.files[0];
      setSelectedFile(file);
      if (!reportTitle) {
        setReportTitle(file.name.replace(/\.[^/.]+$/, ''));
      }
    }
  };

  const handleUploadReport = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedFile) return;

    try {
      setUploading(true);
      setError(null);
      const formData = new FormData();
      formData.append('file', selectedFile);
      formData.append('report', selectedFile);
      formData.append('title', reportTitle || selectedFile.name);

      const res = await axiosClient.post<{ success: boolean; report: Report; message: string }>(
        '/patient/reports',
        formData,
        {
          headers: { 'Content-Type': 'multipart/form-data' },
        }
      );

      if (res.data?.success) {
        setSuccess('Report uploaded successfully. Diagnostic AI summary generated.');
        toast.success('Report uploaded successfully');
        setSelectedFile(null);
        setReportTitle('');
        fetchReports();
      }
    } catch (err: any) {
      const msg = err.response?.data?.message || 'Failed to parse file. Please upload a clear PDF or image.';
      setError(msg);
      toast.error(msg);
    } finally {
      setUploading(false);
    }
  };

  const handleDeleteReport = async (id: string) => {
    if (!confirm('Are you sure you want to remove this report record?')) return;
    try {
      await axiosClient.delete(`/user/reports/${id}`);
      setReports((prev) => prev.filter((r) => r.id !== id));
    } catch {}
  };

  return (
    <div className="space-y-6 max-w-6xl mx-auto">
      {/* Header Banner */}
      <div className="bg-white/80 backdrop-blur-md p-6 sm:p-8 rounded-3xl border border-sky-100 shadow-soft flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
        <div className="space-y-1">
          <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-sky-100 text-river-700 text-xs font-medium">
            <Sparkles className="w-3.5 h-3.5 text-sky-500" />
            <span>AI Diagnostic Telemetry</span>
          </div>
          <h1 className="text-xl sm:text-2xl font-heading font-bold text-ink-900">
            Lab Reports & Blood Tests
          </h1>
          <p className="text-xs text-ink-600 max-w-xl">
            Upload CBC slips and hematology test sheets for instant parameter extraction and AI-assisted summaries.
          </p>
        </div>
      </div>

      {success && (
        <div className="p-4 rounded-2xl bg-mint-100/80 border border-mint-300/80 text-river-800 text-xs flex items-center justify-between font-medium">
          <div className="flex items-center gap-2">
            <CheckCircle2 className="w-4 h-4 text-river-600" />
            <span>{success}</span>
          </div>
          <button onClick={() => setSuccess(null)} className="hover:underline">Dismiss</button>
        </div>
      )}

      {error && (
        <div className="p-4 rounded-2xl bg-rose-50 border border-rose-100 text-danger text-xs flex items-center justify-between font-medium">
          <div className="flex items-center gap-2">
            <AlertCircle className="w-4 h-4" />
            <span>{error}</span>
          </div>
          <button onClick={() => setError(null)} className="hover:underline">Dismiss</button>
        </div>
      )}

      {/* Upload Box */}
      <div className="calm-card p-6 space-y-4">
        <h2 className="font-heading font-semibold text-sm text-ink-900 flex items-center gap-2">
          <Upload className="w-4 h-4 text-sky-500" />
          Upload Diagnostic Slip
        </h2>

        <form onSubmit={handleUploadReport} className="space-y-4">
          <div className="border-2 border-dashed border-sky-200/80 hover:border-sky-400 rounded-2xl p-6 text-center bg-sky-50/40 transition-calm cursor-pointer">
            <input
              type="file"
              id="report-file"
              accept=".pdf,.png,.jpg,.jpeg,.doc,.docx"
              onChange={handleFileSelect}
              className="hidden"
            />
            <label htmlFor="report-file" className="cursor-pointer block space-y-2">
              <div className="w-10 h-10 rounded-xl bg-sky-100 text-sky-600 flex items-center justify-center mx-auto">
                <FileText className="w-5 h-5" />
              </div>
              <div className="text-xs font-semibold text-ink-800">
                {selectedFile ? selectedFile.name : 'Click to select report (PDF, PNG, JPG)'}
              </div>
              <p className="text-[11px] text-ink-500">
                {selectedFile
                  ? `${Math.round(selectedFile.size / 1024)} KB selected`
                  : 'Automated optical parsing for hemoglobin, platelets, and WBC counts'}
              </p>
            </label>
          </div>

          <div className="flex flex-col sm:flex-row gap-3">
            <input
              type="text"
              placeholder="Report Title (e.g. Complete Blood Count - March)"
              value={reportTitle}
              onChange={(e) => setReportTitle(e.target.value)}
              className="flex-1 p-2.5 bg-mist-50 border border-sky-100 rounded-btn text-xs text-ink-900 focus:outline-none focus:ring-2 focus:ring-sky-400 focus:bg-white"
            />
            <button
              type="submit"
              disabled={!selectedFile || uploading}
              className="px-5 py-2.5 rounded-btn bg-sky-500 hover:bg-sky-600 text-white font-semibold text-xs shadow-soft hover-lift transition-calm flex items-center justify-center gap-2 disabled:opacity-50"
            >
              {uploading ? (
                <>
                  <Clock className="w-3.5 h-3.5 animate-spin" />
                  <span>Analyzing with AI...</span>
                </>
              ) : (
                <>
                  <Sparkles className="w-3.5 h-3.5" />
                  <span>Analyze & Save</span>
                </>
              )}
            </button>
          </div>
        </form>
      </div>

      {/* Reports Archive */}
      <div className="space-y-3">
        <h2 className="font-heading font-semibold text-sm text-ink-900 flex items-center gap-2">
          <FileCheck className="w-4 h-4 text-sky-500" />
          Health Records History ({reports.length})
        </h2>

        {loading ? (
          <div className="space-y-3">
            {[1, 2].map((n) => (
              <div key={n} className="calm-card p-5 animate-pulse space-y-2">
                <div className="h-4 bg-sky-100 rounded w-1/4"></div>
                <div className="h-3 bg-sky-50 rounded w-3/4"></div>
              </div>
            ))}
          </div>
        ) : reports.length === 0 ? (
          <div className="calm-card p-12 text-center text-xs text-ink-500 space-y-2">
            <FileText className="w-10 h-10 text-sky-200 mx-auto" />
            <h3 className="font-semibold text-ink-800 text-sm">No Medical Reports Uploaded</h3>
            <p className="max-w-sm mx-auto text-ink-500">
              Upload your lab slips to unlock automated biomarker tracking and clinical summaries.
            </p>
          </div>
        ) : (
          <div className="space-y-3.5">
            {reports.map((report) => {
              const isExpanded = expandedReportId === report.id;
              const abnormalList = Array.isArray(report.abnormalValues)
                ? report.abnormalValues
                : typeof report.abnormal_values === 'string'
                ? JSON.parse(report.abnormal_values || '[]')
                : [];

              return (
                <div key={report.id} className="calm-card overflow-hidden transition-calm">
                  <div className="p-5 flex items-start justify-between gap-4">
                    <div className="flex items-start gap-3.5">
                      <div className="w-10 h-10 rounded-xl bg-sky-50 text-sky-600 flex items-center justify-center flex-shrink-0">
                        <FileText className="w-5 h-5" />
                      </div>
                      <div className="space-y-1">
                        <div className="flex items-center gap-2">
                          <h4 className="font-heading font-semibold text-xs sm:text-sm text-ink-900">
                            {report.file_name}
                          </h4>
                          {report.is_flagged ? (
                            <span className="px-2 py-0.5 rounded-full text-[10px] font-medium bg-amber-50 text-warning border border-amber-200">
                              Biomarker Variation
                            </span>
                          ) : (
                            <span className="px-2 py-0.5 rounded-full text-[10px] font-medium bg-mint-100 text-river-700">
                              Normal
                            </span>
                          )}
                        </div>
                        <p className="text-[11px] text-ink-500">
                          Uploaded on {new Date(report.created_at).toLocaleDateString()}
                        </p>
                        {report.summary && (
                          <p className="text-xs text-ink-600 line-clamp-2 mt-1 leading-relaxed">
                            {report.summary}
                          </p>
                        )}
                      </div>
                    </div>

                    <div className="flex items-center gap-2">
                      <button
                        onClick={() => setExpandedReportId(isExpanded ? null : report.id)}
                        className="px-3 py-1.5 rounded-btn bg-sky-50 hover:bg-sky-100 text-river-700 text-xs font-medium flex items-center gap-1 transition-calm"
                      >
                        <span>{isExpanded ? 'Hide Analysis' : 'View AI Insights'}</span>
                        {isExpanded ? <ChevronUp className="w-3.5 h-3.5" /> : <ChevronDown className="w-3.5 h-3.5" />}
                      </button>
                      <button
                        onClick={() => handleDeleteReport(report.id)}
                        className="p-1.5 text-ink-400 hover:text-danger rounded-btn hover:bg-rose-50 transition-calm"
                        title="Delete Record"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                  </div>

                  {/* Expanded AI Diagnostic Breakdown */}
                  {isExpanded && (
                    <div className="p-5 bg-sky-50/40 border-t border-sky-100 space-y-4 animate-in fade-in duration-150">
                      {report.summary && (
                        <div className="space-y-1">
                          <h5 className="text-[11px] font-semibold text-river-700 uppercase tracking-wider">
                            AI Clinical Synopsis
                          </h5>
                          <p className="text-xs text-ink-800 bg-white p-3.5 rounded-xl border border-sky-100 leading-relaxed">
                            {report.summary}
                          </p>
                        </div>
                      )}

                      {abnormalList.length > 0 && (
                        <div className="space-y-2">
                          <h5 className="text-[11px] font-semibold text-river-700 uppercase tracking-wider">
                            Biomarkers Detected
                          </h5>
                          <div className="rounded-xl border border-sky-100 overflow-hidden bg-white">
                            <table className="w-full text-xs text-left">
                              <thead className="bg-mist-50 text-ink-600 font-semibold border-b border-sky-100">
                                <tr>
                                  <th className="p-2.5">Parameter</th>
                                  <th className="p-2.5">Value</th>
                                  <th className="p-2.5">Normal Range</th>
                                  <th className="p-2.5">Status</th>
                                </tr>
                              </thead>
                              <tbody className="divide-y divide-sky-50">
                                {abnormalList.map((item: any, idx: number) => (
                                  <tr key={idx}>
                                    <td className="p-2.5 font-medium text-ink-900">{item.parameter}</td>
                                    <td className="p-2.5 font-semibold text-ink-900">{item.value}</td>
                                    <td className="p-2.5 text-ink-500">{item.normalRange}</td>
                                    <td className="p-2.5">
                                      <span
                                        className={`px-2 py-0.5 rounded-full text-[10px] font-medium ${
                                          item.status === 'CRITICAL' || item.status === 'HIGH'
                                            ? 'bg-rose-50 text-danger'
                                            : item.status === 'LOW'
                                            ? 'bg-amber-50 text-warning'
                                            : 'bg-mint-100 text-river-700'
                                        }`}
                                      >
                                        {item.status}
                                      </span>
                                    </td>
                                  </tr>
                                ))}
                              </tbody>
                            </table>
                          </div>
                        </div>
                      )}

                      {report.suggested_step && (
                        <div className="p-3.5 rounded-xl bg-mint-100/60 border border-mint-200 text-xs text-river-800 flex items-start gap-2">
                          <Sparkles className="w-4 h-4 text-river-600 flex-shrink-0 mt-0.5" />
                          <div>
                            <span className="font-semibold block">Suggested Next Step</span>
                            <span className="text-ink-700">{report.suggested_step}</span>
                          </div>
                        </div>
                      )}
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
};

export default PatientReports;
