import { useState, useRef, useCallback } from 'react';
import Papa from 'papaparse';
import toast from 'react-hot-toast';
import client from '../api/client';

const TEMPLATE_HEADERS = 'skin,wear,stattrak,marketplace,buy_price,sell_price,date,note';
const TEMPLATE_ROW = 'AK-47 | Redline,FT,false,skinport,15.00,22.00,2024-01-15,bought low';
const TEMPLATE_BLOB = new Blob([`${TEMPLATE_HEADERS}\n${TEMPLATE_ROW}\n`], { type: 'text/csv' });
const TEMPLATE_URL = URL.createObjectURL(TEMPLATE_BLOB);

const COL_MAP = {
  skin: ['skin', 'name', 'item'],
  wear: ['wear'],
  stattrak: ['stattrak'],
  marketplace: ['marketplace', 'market'],
  buyPrice: ['buy', 'buy_price', 'bought'],
  sellPrice: ['sell', 'sell_price', 'sold'],
  boughtAt: ['date', 'bought_at'],
  note: ['note'],
};

function detectMapping(headers) {
  const lower = headers.map((h) => h.toLowerCase());
  const result = {};
  for (const [field, aliases] of Object.entries(COL_MAP)) {
    const found = aliases.find((a) => lower.includes(a));
    result[field] = found
      ? headers[lower.indexOf(found)]
      : null;
  }
  return result;
}

export default function CsvImport() {
  const [dragging, setDragging] = useState(false);
  const [file, setFile] = useState(null);
  const [preview, setPreview] = useState(null);
  const [mapping, setMapping] = useState(null);
  const [result, setResult] = useState(null);
  const [loading, setLoading] = useState(false);
  const inputRef = useRef();

  const processFile = useCallback((f) => {
    if (!f || !f.name.endsWith('.csv')) {
      toast.error('Please select a .csv file');
      return;
    }
    setFile(f);
    setResult(null);

    Papa.parse(f, {
      header: true,
      skipEmptyLines: true,
      preview: 5,
      complete: ({ data, meta }) => {
        setPreview(data);
        setMapping(detectMapping(meta.fields ?? []));
      },
    });
  }, []);

  const onDrop = useCallback((e) => {
    e.preventDefault();
    setDragging(false);
    processFile(e.dataTransfer.files[0]);
  }, [processFile]);

  const onDragOver = (e) => { e.preventDefault(); setDragging(true); };
  const onDragLeave = () => setDragging(false);

  const handleImport = async () => {
    if (!file) return;
    setLoading(true);
    try {
      const form = new FormData();
      form.append('file', file);
      const { data } = await client.post('/import/csv', form);
      setResult(data);
      if (data.imported > 0) toast.success(`${data.imported} flip-uri importate!`);
      if (data.skipped > 0) toast.error(`${data.skipped} rânduri sărite`);
      setFile(null);
      setPreview(null);
      setMapping(null);
    } catch (err) {
      toast.error(err.response?.data?.message ?? 'Import failed');
    } finally {
      setLoading(false);
    }
  };

  const reset = () => {
    setFile(null);
    setPreview(null);
    setMapping(null);
    setResult(null);
    if (inputRef.current) inputRef.current.value = '';
  };

  return (
    <div className="flex flex-col gap-5">
      {/* Drop zone */}
      {!file && (
        <div
          onDrop={onDrop}
          onDragOver={onDragOver}
          onDragLeave={onDragLeave}
          onClick={() => inputRef.current?.click()}
          className={`border-2 border-dashed rounded-xl px-6 py-10 text-center cursor-pointer transition-colors
            ${dragging ? 'border-indigo-500 bg-indigo-500/5' : 'border-slate-700 hover:border-slate-500'}`}
        >
          <p className="text-slate-400 text-sm">
            Drag & drop a <span className="text-white">.csv</span> file here, or{' '}
            <span className="text-indigo-400 underline">browse</span>
          </p>
          <p className="text-slate-600 text-xs mt-1">Max 5 MB</p>
          <input
            ref={inputRef}
            type="file"
            accept=".csv"
            className="hidden"
            onChange={(e) => processFile(e.target.files[0])}
          />
        </div>
      )}

      {/* File selected */}
      {file && (
        <div className="flex items-center justify-between bg-slate-800 rounded-lg px-4 py-3 text-sm">
          <span className="text-slate-300">{file.name}</span>
          <button onClick={reset} className="text-slate-500 hover:text-red-400 transition-colors text-xs">
            Remove
          </button>
        </div>
      )}

      {/* Column mapping */}
      {mapping && (
        <div>
          <p className="text-xs text-slate-500 uppercase tracking-wider mb-2">Detected columns</p>
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
            {Object.entries(mapping).map(([field, col]) => (
              <div key={field} className="bg-slate-800 rounded-md px-3 py-2 flex flex-col gap-0.5">
                <span className="text-xs text-slate-500">{field}</span>
                <span className={`text-xs font-medium ${col ? 'text-emerald-400' : 'text-slate-600'}`}>
                  {col ?? 'not found'}
                </span>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Preview table */}
      {preview?.length > 0 && (
        <div>
          <p className="text-xs text-slate-500 uppercase tracking-wider mb-2">
            Preview — first {preview.length} rows
          </p>
          <div className="overflow-x-auto rounded-lg border border-slate-800">
            <table className="w-full text-xs text-left">
              <thead>
                <tr className="border-b border-slate-800">
                  {Object.keys(preview[0]).map((h) => (
                    <th key={h} className="px-3 py-2 text-slate-500 font-medium whitespace-nowrap">
                      {h}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-800/60">
                {preview.map((row, i) => (
                  <tr key={i}>
                    {Object.values(row).map((v, j) => (
                      <td key={j} className="px-3 py-2 text-slate-300 whitespace-nowrap">
                        {v}
                      </td>
                    ))}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* Result banner */}
      {result && (
        <div className="bg-slate-800 border border-slate-700 rounded-lg px-4 py-3 text-sm flex flex-col gap-1">
          <p className="text-emerald-400 font-medium">
            {result.imported} flip-uri importate
            {result.skipped > 0 && (
              <span className="text-yellow-400 ml-2">· {result.skipped} rânduri sărite</span>
            )}
          </p>
          {result.errors?.length > 0 && (
            <ul className="mt-1 flex flex-col gap-0.5">
              {result.errors.slice(0, 5).map((e, i) => (
                <li key={i} className="text-xs text-slate-500">
                  Linia {e.line}: {e.reason}
                </li>
              ))}
              {result.errors.length > 5 && (
                <li className="text-xs text-slate-600">…și încă {result.errors.length - 5} erori</li>
              )}
            </ul>
          )}
        </div>
      )}

      {/* Actions */}
      <div className="flex items-center gap-3">
        {file && (
          <button
            onClick={handleImport}
            disabled={loading}
            className="bg-indigo-600 hover:bg-indigo-500 disabled:opacity-50 text-white text-sm font-medium rounded-md px-5 py-2 transition-colors"
          >
            {loading ? 'Importing…' : 'Import'}
          </button>
        )}
        <a
          href={TEMPLATE_URL}
          download="csflipp-template.csv"
          className="text-sm text-slate-400 hover:text-white transition-colors underline underline-offset-2"
        >
          Download template CSV
        </a>
      </div>
    </div>
  );
}
