'use client';

import { useEffect, useState, use } from 'react';
import { useRouter } from 'next/navigation';

export default function ApplicationFormPage({ params }: { params: Promise<{ id: string }> }) {
  const unwrappedParams = use(params);
  const router = useRouter();
  const [appData, setAppData] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState(false);
  const [answers, setAnswers] = useState<Record<string, string>>({});
  const [selectedDomainIds, setSelectedDomainIds] = useState<string[]>([]);
  const [userProfile, setUserProfile] = useState<any>(null);

  useEffect(() => {
    // Fetch auth/user info
    fetch('/api/auth/me')
      .then(res => res.json())
      .then(data => {
        if (!data.authenticated) {
          router.push('/login');
        } else {
          setUserProfile(data.user);
        }
      });

    // Fetch Application
    fetch(`/api/applications/${unwrappedParams.id}`)
      .then(res => res.json())
      .then(data => {
        if (data.error) setError(data.error);
        else {
          setAppData(data);
          if (data.allDomains?.length === 1) {
            setSelectedDomainIds([data.allDomains[0]._id]);
          }
        }
      })
      .finally(() => setLoading(false));
  }, [unwrappedParams.id, router]);

  // Autofill logic
  useEffect(() => {
    if (appData?.version?.fields && userProfile) {
      const initialAnswers: Record<string, string> = {};
      appData.version.fields.forEach((field: any) => {
        if (field.autofill === 'EMAIL') initialAnswers[field.id] = userProfile.email || '';
        else if (field.autofill === 'NAME') initialAnswers[field.id] = userProfile.name || '';
        else if (field.autofill === 'PASSOUT_YEAR') initialAnswers[field.id] = userProfile.passoutYear?.toString() || '';
        else initialAnswers[field.id] = '';
      });
      setAnswers(initialAnswers);
    }
  }, [appData, userProfile]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitting(true);
    setError('');

    try {
      const res = await fetch(`/api/applications/${unwrappedParams.id}/submit`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ ...answers, selectedDomainIds }),
      });

      if (!res.ok) {
        const data = await res.json();
        throw new Error(data.error || 'Failed to submit');
      }

      setSuccess(true);
    } catch (err: any) {
      setError(err.message);
    } finally {
      setSubmitting(false);
    }
  };

  if (loading) return <div className="p-8 text-center">Loading application...</div>;
  if (!appData?.app) return <div className="p-8 text-center text-red-500">{error || 'Application not found'}</div>;

  if (success) {
    return (
      <div className="max-w-3xl mx-auto p-8 mt-12 bg-white rounded-lg shadow border border-green-100 text-center">
        <h2 className="text-2xl font-bold text-green-600 mb-4">Application Submitted Successfully!</h2>
        <p className="text-gray-600 mb-8">Thank you for applying.</p>
        <button onClick={() => router.push('/my-applications')} className="bg-blue-600 text-white px-6 py-2 rounded hover:bg-blue-700">
          View My Applications
        </button>
      </div>
    );
  }

  return (
    <div className="max-w-3xl mx-auto p-8 my-8 bg-white rounded-lg shadow-sm border border-gray-100">
      <div className="border-b pb-6 mb-6">
        <h1 className="text-3xl font-bold text-gray-900">{appData.app.title}</h1>
        <p className="mt-4 text-gray-600">{appData.app.description}</p>
        <div className="mt-4 inline-block bg-yellow-50 text-yellow-800 text-xs px-2 py-1 rounded">
          Deadline: {new Date(appData.app.endAt).toLocaleString()}
        </div>
      </div>

      {error && <div className="bg-red-50 text-red-500 p-4 rounded mb-6 border border-red-100">{error}</div>}

      <form onSubmit={handleSubmit} className="space-y-6">
        <div className="bg-blue-50 p-4 rounded border border-blue-100">
          <label className="block text-sm font-medium text-gray-900 mb-2">
            Select Domain(s) you are applying for <span className="text-red-500">*</span>
          </label>
          <div className="space-y-2">
            {appData.allDomains?.map((domain: any) => (
              <label key={domain._id} className="flex items-center">
                <input
                  type="checkbox"
                  required={selectedDomainIds.length === 0}
                  checked={selectedDomainIds.includes(domain._id)}
                  onChange={(e) => {
                    if (e.target.checked) setSelectedDomainIds([...selectedDomainIds, domain._id]);
                    else setSelectedDomainIds(selectedDomainIds.filter(id => id !== domain._id));
                  }}
                  className="h-4 w-4 text-blue-600 focus:ring-blue-500 border-gray-300 rounded"
                />
                <span className="ml-2 text-sm text-gray-800">{domain.name}</span>
              </label>
            ))}
          </div>
        </div>

        {appData.version.fields.map((field: any) => {
          // Calculate if this field is required based on selected domains
          let isRequired = field.required;
          if (field.requiredType === 'ALL') isRequired = true;
          else if (field.requiredType === 'OPTIONAL') isRequired = false;
          else if (field.requiredType === 'CATEGORY') {
            const selectedCategories = appData.allDomains
              ?.filter((d: any) => selectedDomainIds.includes(d._id))
              .map((d: any) => d.categoryId);
            isRequired = field.requiredCategoryIds?.some((c: string) => selectedCategories?.includes(c)) || false;
          }

          return (
            <div key={field.id} className="bg-gray-50 p-4 rounded border border-gray-100">
              <label className="block text-sm font-medium text-gray-900 mb-1">
                {field.label} {isRequired && <span className="text-red-500">*</span>}
              </label>
              {field.description && <p className="text-xs text-gray-500 mb-2">{field.description}</p>}
              
              <input
                type={field.type === 'INTEGER' ? 'number' : field.type === 'EMAIL' ? 'email' : 'text'}
                required={isRequired}
                placeholder={field.placeholder || ''}
                value={answers[field.id] || ''}
                onChange={(e) => setAnswers({ ...answers, [field.id]: e.target.value })}
                className="mt-1 block w-full rounded-md border-gray-300 shadow-sm focus:border-blue-500 focus:ring-blue-500 p-2.5 border bg-white"
              />
            </div>
          );
        })}

        <div className="pt-4 border-t">
          <button 
            type="submit" 
            disabled={submitting} 
            className="w-full bg-blue-600 text-white px-6 py-3 rounded shadow hover:bg-blue-700 disabled:opacity-50 text-lg font-medium"
          >
            {submitting ? 'Submitting...' : 'Submit Application'}
          </button>
        </div>
      </form>
    </div>
  );
}
