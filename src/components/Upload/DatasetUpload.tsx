import React, { useRef, useState } from 'react';
import {
  AlertCircle,
  CheckCircle2,
  Database,
  Download,
  FileSpreadsheet,
  Info,
  RefreshCw,
  UploadCloud,
} from 'lucide-react';
import Papa from 'papaparse';
import { generateSampleRawRows, SAMPLE_HEADERS } from '../../data/sampleDataset';
import {
  CANONICAL_FIELDS,
  CanonicalField,
  ColumnMapping,
  DatasetState,
} from '../../types/retail';
import { parseUploadedFile } from '../../utils/datasetParser';

interface DatasetUploadProps {
  activeDataset: DatasetState;
  uploadedDataset: DatasetState | null;
  onUploadParsed: (fileName: string, headers: string[], rows: Record<string, unknown>[]) => void;
  onUpdateMapping: (nextMapping: ColumnMapping) => void;
  onSwitchToSample: () => void;
  onSwitchToUploaded: () => void;
  onGoToDashboard: () => void;
}

export const DatasetUpload: React.FC<DatasetUploadProps> = ({
  activeDataset,
  uploadedDataset,
  onUploadParsed,
  onUpdateMapping,
  onSwitchToSample,
  onSwitchToUploaded,
  onGoToDashboard,
}) => {
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [dragging, setDragging] = useState(false);
  const [loading, setLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [draftMapping, setDraftMapping] = useState<ColumnMapping>(activeDataset.mapping);
  const [mappingSyncedId, setMappingSyncedId] = useState<string>(activeDataset.id);

  if (mappingSyncedId !== activeDataset.id) {
    setMappingSyncedId(activeDataset.id);
    setDraftMapping(activeDataset.mapping);
  }

  const handleFile = async (file: File) => {
    setErrorMsg(null);
    setLoading(true);
    try {
      const { headers, rows } = await parseUploadedFile(file);
      onUploadParsed(file.name, headers, rows);
    } catch (err) {
      setErrorMsg(
        err instanceof Error ? err.message : 'Unable to parse the selected file.'
      );
    } finally {
      setLoading(false);
    }
  };

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) handleFile(file);
    e.target.value = '';
  };

  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault();
    setDragging(false);
    const file = e.dataTransfer.files?.[0];
    if (file) handleFile(file);
  };

  const handleDownloadTemplate = () => {
    const sampleRows = generateSampleRawRows().slice(0, 60);
    const csv = Papa.unparse(sampleRows, { columns: SAMPLE_HEADERS });
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'sample-retail-template.csv';
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    setTimeout(() => URL.revokeObjectURL(url), 1000);
  };

  const handleMappingChange = (field: CanonicalField, header: string) => {
    setDraftMapping((prev) => ({
      ...prev,
      [field]: header === '' ? null : header,
    }));
  };

  const { cleaningReport } = activeDataset;
  const previewRows = activeDataset.rawRows.slice(0, 12);

  return (
    <div className="space-y-6">
      {/* Top Action & Dropzone Grid */}
      <div className="grid grid-cols-1 xl:grid-cols-3 gap-6">
        <section
          onDragOver={(e) => {
            e.preventDefault();
            setDragging(true);
          }}
          onDragLeave={() => setDragging(false)}
          onDrop={handleDrop}
          className={`xl:col-span-2 bg-white border-2 border-dashed rounded-xl p-8 text-center transition-colors ${
            dragging ? 'border-blue-500 bg-blue-50/40' : 'border-slate-300 hover:border-blue-400'
          }`}
        >
          <input
            ref={fileInputRef}
            type="file"
            accept=".csv,.xlsx,.xls"
            onChange={handleFileChange}
            className="hidden"
          />
          <div className="w-12 h-12 rounded-xl bg-blue-50 text-blue-600 flex items-center justify-center mx-auto mb-3">
            <UploadCloud className="w-6 h-6" />
          </div>
          <h2 className="text-base font-semibold text-slate-900">
            Upload Retail Sales Dataset (CSV or Excel)
          </h2>
          <p className="text-xs text-slate-500 mt-1.5 max-w-lg mx-auto leading-relaxed">
            Drag and drop a <code className="font-mono-tabular">.csv</code>,{' '}
            <code className="font-mono-tabular">.xlsx</code>, or{' '}
            <code className="font-mono-tabular">.xls</code> file here. All records are parsed and
            analyzed locally in your browser—customer data never leaves your device.
          </p>

          <div className="mt-5 flex flex-wrap items-center justify-center gap-3">
            <button
              type="button"
              disabled={loading}
              onClick={() => fileInputRef.current?.click()}
              className="inline-flex items-center gap-2 px-4 py-2 text-xs font-medium text-white bg-blue-600 hover:bg-blue-700 rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer disabled:opacity-50"
            >
              <FileSpreadsheet className="w-4 h-4" />
              <span>{loading ? 'Parsing File...' : 'Choose CSV / Excel File'}</span>
            </button>

            <button
              type="button"
              onClick={handleDownloadTemplate}
              className="inline-flex items-center gap-2 px-4 py-2 text-xs font-medium text-slate-700 bg-slate-100 hover:bg-slate-200 rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              <Download className="w-4 h-4" />
              <span>Download Sample CSV</span>
            </button>
          </div>

          {errorMsg && (
            <div className="mt-4 p-3 bg-red-50 border border-red-200 rounded-lg text-xs text-red-700 text-left flex items-start gap-2 max-w-xl mx-auto">
              <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
              <span>{errorMsg}</span>
            </div>
          )}
        </section>

        {/* Dataset Switcher & Current Status */}
        <section className="bg-white border border-slate-200 rounded-xl p-5 shadow-xs flex flex-col justify-between">
          <div>
            <h3 className="text-base font-semibold text-slate-900">Active Dataset Source</h3>
            <p className="text-xs text-slate-500 mt-0.5">
              Switch between demonstration records and your uploaded store file
            </p>

            <div className="mt-4 space-y-2.5 text-xs">
              <div className="flex items-center justify-between py-2 border-b border-slate-100">
                <span className="text-slate-500">Filename</span>
                <span className="font-medium text-slate-900 truncate max-w-[170px]">
                  {activeDataset.fileName}
                </span>
              </div>
              <div className="flex items-center justify-between py-2 border-b border-slate-100">
                <span className="text-slate-500">Mode</span>
                <span
                  className={`font-semibold ${
                    activeDataset.isSample ? 'text-amber-700' : 'text-blue-700'
                  }`}
                >
                  {activeDataset.isSample ? 'DEMONSTRATION DATA' : 'User Uploaded File'}
                </span>
              </div>
              <div className="flex items-center justify-between py-2 border-b border-slate-100">
                <span className="text-slate-500">Raw Rows</span>
                <span className="font-mono-tabular font-medium text-slate-900">
                  {cleaningReport.totalRawRows.toLocaleString()}
                </span>
              </div>
              <div className="flex items-center justify-between py-2 border-b border-slate-100">
                <span className="text-slate-500">Columns Detected</span>
                <span className="font-mono-tabular font-medium text-slate-900">
                  {cleaningReport.totalColumns}
                </span>
              </div>
              <div className="flex items-center justify-between py-2">
                <span className="text-slate-500">Valid Analyzed Rows</span>
                <span className="font-mono-tabular font-semibold text-emerald-700">
                  {cleaningReport.validAnalyzedRows.toLocaleString()}
                </span>
              </div>
            </div>
          </div>

          <div className="mt-5 flex flex-wrap gap-2">
            {!activeDataset.isSample && (
              <button
                type="button"
                onClick={onSwitchToSample}
                className="flex-1 inline-flex items-center justify-center gap-1.5 px-3 py-2 text-xs font-medium text-slate-700 bg-slate-100 hover:bg-slate-200 rounded-lg transition-colors whitespace-nowrap cursor-pointer"
              >
                <Database className="w-3.5 h-3.5" />
                <span>Load Sample Data</span>
              </button>
            )}
            {activeDataset.isSample && uploadedDataset && (
              <button
                type="button"
                onClick={onSwitchToUploaded}
                className="flex-1 inline-flex items-center justify-center gap-1.5 px-3 py-2 text-xs font-medium text-white bg-blue-600 hover:bg-blue-700 rounded-lg transition-colors whitespace-nowrap cursor-pointer"
              >
                <FileSpreadsheet className="w-3.5 h-3.5" />
                <span>Use Uploaded File</span>
              </button>
            )}
            <button
              type="button"
              onClick={onGoToDashboard}
              className="flex-1 inline-flex items-center justify-center gap-1.5 px-3 py-2 text-xs font-medium text-blue-700 bg-blue-50 hover:bg-blue-100 rounded-lg transition-colors whitespace-nowrap cursor-pointer"
            >
              <span>View Dashboard</span>
            </button>
          </div>
        </section>
      </div>

      {/* Validation Status & Cleaning Transparency */}
      <section className="bg-white border border-slate-200 rounded-xl p-5 shadow-xs">
        <div className="flex flex-wrap items-center justify-between gap-3 mb-4">
          <div className="flex items-center gap-2.5">
            {cleaningReport.validationStatus === 'valid' ? (
              <CheckCircle2 className="w-5 h-5 text-emerald-600" />
            ) : cleaningReport.validationStatus === 'warnings' ? (
              <Info className="w-5 h-5 text-amber-600" />
            ) : (
              <AlertCircle className="w-5 h-5 text-red-600" />
            )}
            <div>
              <h3 className="text-base font-semibold text-slate-900">
                Data Validation &amp; Cleaning Report
              </h3>
              <p className="text-xs text-slate-500">
                {cleaningReport.validationStatus === 'valid'
                  ? 'Passed all structural and numerical checks'
                  : cleaningReport.validationStatus === 'warnings'
                  ? 'Dataset loaded with non-blocking data quality notes'
                  : 'Required columns or valid records missing'}
              </p>
            </div>
          </div>
          <div className="text-xs text-slate-500 font-mono-tabular">
            Duplicates detected: {cleaningReport.duplicateRowsDetected} · Invalid dates:{' '}
            {cleaningReport.invalidDatesCount} · Invalid numbers: {cleaningReport.invalidNumbersCount}
          </div>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          {/* Cleaning Operations Log */}
          <div>
            <h4 className="text-xs font-semibold text-slate-700 mb-2">
              Validation Messages &amp; Cleaning Operations
            </h4>
            <ul className="space-y-2 text-xs text-slate-600">
              {cleaningReport.validationMessages.map((msg, i) => (
                <li key={`vm-${i}`} className="flex items-start gap-2 bg-slate-50 p-2.5 rounded-lg border border-slate-200/70">
                  <span className="font-semibold text-slate-800">Status:</span>
                  <span>{msg}</span>
                </li>
              ))}
              {cleaningReport.cleaningSteps.map((step, i) => (
                <li key={`cs-${i}`} className="flex items-start gap-2 px-1">
                  <span className="text-blue-600 font-semibold">•</span>
                  <span>{step}</span>
                </li>
              ))}
            </ul>
          </div>

          {/* Missing Values Breakdown + Excluded Rows */}
          <div>
            <h4 className="text-xs font-semibold text-slate-700 mb-2">
              Missing Values by Mapped Field
            </h4>
            <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
              {CANONICAL_FIELDS.map((field) => {
                const isMapped = Boolean(activeDataset.mapping[field.key]);
                const missing = cleaningReport.missingValuesByField[field.key];
                return (
                  <div
                    key={field.key}
                    className="p-2.5 bg-slate-50 border border-slate-200/80 rounded-lg text-xs"
                  >
                    <div className="text-slate-600 truncate">{field.label}</div>
                    <div className="font-mono-tabular font-semibold mt-0.5 text-slate-900">
                      {!isMapped ? (
                        <span className="text-slate-400 font-normal">Unmapped</span>
                      ) : missing > 0 ? (
                        <span className="text-amber-700">{missing} missing</span>
                      ) : (
                        <span className="text-emerald-700">0 missing</span>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>

            {cleaningReport.excludedRows.length > 0 && (
              <div className="mt-4">
                <h4 className="text-xs font-semibold text-slate-700 mb-1.5">
                  Excluded Row Log (First 10 of {cleaningReport.excludedRows.length})
                </h4>
                <div className="max-h-28 overflow-y-auto bg-slate-50 border border-slate-200 rounded-lg p-2 text-xs space-y-1">
                  {cleaningReport.excludedRows.slice(0, 10).map((ex) => (
                    <div key={`${ex.rowIndex}-${ex.reason}`} className="text-slate-600 font-mono-tabular">
                      Row #{ex.rowIndex}: {ex.reason}
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>
        </div>
      </section>

      {/* Column Mapping Section */}
      <section className="bg-white border border-slate-200 rounded-xl p-5 shadow-xs">
        <div className="flex flex-wrap items-center justify-between gap-3 mb-4">
          <div>
            <h3 className="text-base font-semibold text-slate-900">Column Name Mapping</h3>
            <p className="text-xs text-slate-500 mt-0.5">
              Map your file&apos;s column headers to standard retail analytics fields. Original raw
              records remain untouched.
            </p>
          </div>
          <button
            type="button"
            onClick={() => onUpdateMapping(draftMapping)}
            className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-medium text-white bg-blue-600 hover:bg-blue-700 rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            <RefreshCw className="w-3.5 h-3.5" />
            <span>Apply Column Mapping</span>
          </button>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-4">
          {CANONICAL_FIELDS.map((field) => (
            <div key={field.key} className="space-y-1">
              <label
                htmlFor={`map-${field.key}`}
                className="block text-xs font-medium text-slate-700"
              >
                {field.label}
                {field.required && <span className="text-red-600 ml-0.5">*</span>}
              </label>
              <select
                id={`map-${field.key}`}
                value={draftMapping[field.key] ?? ''}
                onChange={(e) => handleMappingChange(field.key, e.target.value)}
                className="w-full px-2.5 py-1.5 text-xs bg-white border border-slate-200 rounded-lg text-slate-800 focus:outline-none focus:border-blue-500"
              >
                <option value="">-- Not Mapped --</option>
                {activeDataset.rawHeaders.map((header) => (
                  <option key={header} value={header}>
                    {header}
                  </option>
                ))}
              </select>
              <p className="text-[11px] text-slate-400 leading-tight">{field.description}</p>
            </div>
          ))}
        </div>
      </section>

      {/* Raw Dataset Preview */}
      <section className="bg-white border border-slate-200 rounded-xl shadow-xs overflow-hidden">
        <div className="px-5 py-4 border-b border-slate-100 flex flex-wrap items-center justify-between gap-2">
          <div>
            <h3 className="text-base font-semibold text-slate-900">Raw Dataset Preview</h3>
            <p className="text-xs text-slate-500 mt-0.5">
              Showing first {previewRows.length} unmodified rows · {activeDataset.rawHeaders.length} columns:{' '}
              {activeDataset.rawHeaders.join(', ')}
            </p>
          </div>
        </div>
        <div className="overflow-x-auto max-h-[340px]">
          <table className="w-full text-left border-collapse">
            <thead className="sticky top-0 bg-slate-50 border-b border-slate-200 text-xs font-semibold text-slate-600">
              <tr>
                <th className="py-2.5 px-3 w-12">#</th>
                {activeDataset.rawHeaders.map((h) => (
                  <th key={h} className="py-2.5 px-3 whitespace-nowrap">
                    {h}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 text-xs">
              {previewRows.map((row, idx) => (
                <tr key={idx} className="hover:bg-slate-50/70">
                  <td className="py-2 px-3 font-mono-tabular text-slate-400">{idx + 1}</td>
                  {activeDataset.rawHeaders.map((h) => (
                    <td key={h} className="py-2 px-3 text-slate-700 whitespace-nowrap max-w-[200px] truncate">
                      {row[h] !== undefined && row[h] !== null && String(row[h]) !== ''
                        ? String(row[h])
                        : '—'}
                    </td>
                  ))}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>
    </div>
  );
};
