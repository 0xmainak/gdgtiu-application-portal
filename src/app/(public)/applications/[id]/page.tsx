'use client';

import { useEffect, useState, use } from 'react';
import { useRouter } from 'next/navigation';
import Link from 'next/link';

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
  const [isDropdownOpen, setIsDropdownOpen] = useState(false);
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

    if (selectedDomainIds.length === 0) {
      setError('Please select at least one domain to apply for.');
      setSubmitting(false);
      return;
    }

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
    <div className="max-w-3xl mx-auto py-12 px-4 sm:px-6 lg:px-8">
      <Link href="/" className="inline-flex items-center text-sm font-medium text-[#1a73e8] hover:text-[#1557b0] mb-6 transition-colors">
        <svg className="w-4 h-4 mr-1" fill="none" viewBox="0 0 24 24" stroke="currentColor">
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M10 19l-7-7m0 0l7-7m-7 7h18" />
        </svg>
        Back to roles
      </Link>

      <div className="bg-white rounded-2xl shadow-sm border border-[#dadce0] overflow-hidden">
        <div className="p-8 border-b border-[#dadce0] bg-[#f8f9fa]">
          <h1 className="text-3xl font-medium text-[#202124] mb-3">{appData.app.title}</h1>
          <p className="text-base text-[#5f6368] whitespace-pre-wrap">{appData.app.description}</p>
          <div className="mt-6 flex items-center">
            <span className="inline-flex items-center px-3 py-1 rounded-full text-xs font-medium bg-[#e8f0fe] text-[#1967d2]">
              Deadline: {new Date(appData.app.endAt).toLocaleDateString()}
            </span>
          </div>
        </div>

        {error && (
          <div className="m-8 bg-[#fce8e6] text-[#c5221f] p-4 rounded-lg border border-[#fad2cf] flex items-start">
            <svg className="w-5 h-5 mr-3 mt-0.5 flex-shrink-0" fill="currentColor" viewBox="0 0 20 20">
              <path fillRule="evenodd" d="M10 18a8 8 0 100-16 8 8 0 000 16zM8.707 7.293a1 1 0 00-1.414 1.414L8.586 10l-1.293 1.293a1 1 0 101.414 1.414L10 11.414l1.293 1.293a1 1 0 001.414-1.414L11.414 10l1.293-1.293a1 1 0 00-1.414-1.414L10 8.586 8.707 7.293z" clipRule="evenodd" />
            </svg>
            <span>{error}</span>
          </div>
        )}

        <form onSubmit={handleSubmit} className="p-8 space-y-8">
          <div className="space-y-4">
            <h3 className="text-lg font-medium text-[#202124]">Select Domain(s)</h3>
            <p className="text-sm text-[#5f6368]">Choose the domains you are interested in applying for. <span className="text-[#d93025]">*</span></p>
            
            <div className="relative mt-4">
              <button
                type="button"
                onClick={() => setIsDropdownOpen(!isDropdownOpen)}
                className="w-full flex items-center justify-between p-3 border border-[#dadce0] rounded-md bg-white text-left focus:outline-none focus:ring-1 focus:ring-[#1a73e8]"
              >
                <span className={selectedDomainIds.length === 0 ? "text-[#5f6368]" : "text-[#202124]"}>
                  {selectedDomainIds.length === 0 
                    ? "Select domains..." 
                    : `${selectedDomainIds.length} domain(s) selected`}
                </span>
                <svg className={`w-5 h-5 text-gray-400 transform transition-transform ${isDropdownOpen ? 'rotate-180' : ''}`} fill="none" viewBox="0 0 24 24" stroke="currentColor">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M19 9l-7 7-7-7" />
                </svg>
              </button>
              
              {isDropdownOpen && (
                <div className="absolute z-10 w-full mt-1 bg-white border border-[#dadce0] rounded-md shadow-lg max-h-60 overflow-y-auto">
                  {appData.allDomains?.map((domain: any) => (
                    <label 
                      key={domain._id} 
                      className="flex items-center p-3 hover:bg-[#f8f9fa] cursor-pointer border-b border-gray-100 last:border-b-0"
                    >
                      <input
                        type="checkbox"
                        checked={selectedDomainIds.includes(domain._id)}
                        onChange={(e) => {
                          if (e.target.checked) setSelectedDomainIds([...selectedDomainIds, domain._id]);
                          else setSelectedDomainIds(selectedDomainIds.filter(id => id !== domain._id));
                        }}
                        className="h-4 w-4 text-[#1a73e8] border-gray-300 rounded focus:ring-[#1a73e8]"
                      />
                      <span className="ml-3 text-sm text-[#202124]">{domain.name}</span>
                    </label>
                  ))}
                </div>
              )}
            </div>
          </div>

          <hr className="border-[#dadce0]" />

          <div className="space-y-6">
            <h3 className="text-lg font-medium text-[#202124]">Application Details</h3>
            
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
                <div key={field.id} className="space-y-1">
                  <label className="block text-sm font-medium text-[#3c4043]">
                    {field.label} {isRequired && <span className="text-[#d93025]">*</span>}
                  </label>
                  {field.description && <p className="text-xs text-[#5f6368] mb-2">{field.description}</p>}
                  
                  <input
                    type={field.type === 'INTEGER' ? 'number' : field.type === 'EMAIL' ? 'email' : 'text'}
                    required={isRequired}
                    placeholder={field.placeholder || ''}
                    value={answers[field.id] || ''}
                    onChange={(e) => setAnswers({ ...answers, [field.id]: e.target.value })}
                    className="block w-full rounded-md border-[#dadce0] focus:border-[#1a73e8] focus:ring-1 focus:ring-[#1a73e8] outline-none p-3 border text-[#202124] transition-shadow placeholder-[#9aa0a6]"
                  />
                </div>
              );
            })}
          </div>

          <div className="pt-6">
            <button 
              type="submit" 
              disabled={submitting} 
              className="w-full sm:w-auto inline-flex justify-center items-center px-8 py-3 border border-transparent text-base font-medium rounded-full shadow-sm text-white bg-[#1a73e8] hover:bg-[#1557b0] focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-[#1a73e8] disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
            >
              {submitting ? (
                <>
                  <svg className="animate-spin -ml-1 mr-3 h-5 w-5 text-white" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24">
                    <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle>
                    <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
                  </svg>
                  Submitting...
                </>
              ) : 'Submit Application'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
