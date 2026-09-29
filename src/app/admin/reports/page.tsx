'use client';

import { useState } from 'react';

export default function ReportsPage() {
  const [error, setError] = useState('');

  const handleExport = (format: 'csv' | 'xlsx') => {
    setError('');
    window.location.href = `/api/admin/reports?format=${format}`;
  };

  return (
    <div className="p-8">
      <h1 className="text-2xl font-bold mb-6">Global Reports</h1>
      
      {error && <div className="bg-red-50 text-red-500 p-4 rounded mb-6">{error}</div>}

      <div className="bg-white p-6 rounded-lg shadow-sm border border-gray-200">
        <h2 className="text-lg font-semibold mb-4">Export Submissions Data</h2>
        <p className="text-gray-600 mb-6 text-sm">
          Export all applicant submissions. Ensure you handle this data securely as it contains personally identifiable information.
        </p>

        <div className="flex gap-4">
          <button 
            onClick={() => handleExport('csv')}
            className="bg-green-600 text-white px-6 py-2 rounded shadow hover:bg-green-700"
          >
            Export as CSV
          </button>
          
          <button 
            onClick={() => handleExport('xlsx')}
            className="bg-blue-600 text-white px-6 py-2 rounded shadow hover:bg-blue-700"
          >
            Export as XLSX (Excel)
          </button>
        </div>
      </div>
    </div>
  );
}
