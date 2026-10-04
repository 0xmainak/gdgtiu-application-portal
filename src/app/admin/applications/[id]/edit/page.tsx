'use client';

import { useState, useEffect } from 'react';
import { useRouter, useParams } from 'next/navigation';
import { ArrowDown, ArrowUp, Plus, Sparkles, Trash2 } from 'lucide-react';
import { ApplicationField, ApplicationFieldType, AutofillSource, FieldRequirementType } from '@/types';
import { readError } from '@/lib/client';

type Category = { _id: string; name: string };

const TYPE_OPTIONS: { value: ApplicationFieldType; label: string }[] = [
  { value: 'STRING', label: 'Short text' },
  { value: 'LONG_TEXT', label: 'Long text (paragraph)' },
  { value: 'URL', label: 'Link (URL)' },
  { value: 'SELECT', label: 'Dropdown' },
  { value: 'INTEGER', label: 'Number' },
  { value: 'PHONE', label: 'Phone number' },
  { value: 'EMAIL', label: 'Email' },
];

const slugify = (text: string) =>
  text.toLowerCase().replace(/[^a-z0-9]+/g, '_').replace(/^_+|_+$/g, '').slice(0, 40);

let fieldCounter = 0;
function makeField(partial: Partial<ApplicationField> = {}): ApplicationField {
  fieldCounter += 1;
  const requiredType = partial.requiredType ?? 'ALL';
  return {
    id: `field_${Date.now()}_${fieldCounter}`,
    key: partial.key ?? (partial.label ? slugify(partial.label) : ''),
    label: '',
    type: 'STRING',
    requiredType,
    required: requiredType === 'ALL',
    requiredCategoryIds: [],
    order: 0,
    autofill: 'NONE',
    ...partial,
  };
}

/** The standard recruitment form: common questions + track-specific requirements. */
function recommendedFields(categories: Category[]): ApplicationField[] {
  const isNonTech = (c: Category) => /non/i.test(c.name);
  const techIds = categories.filter((c) => /tech/i.test(c.name) && !isNonTech(c)).map((c) => c._id);
  const nonTechIds = categories.filter(isNonTech).map((c) => c._id);
  const year = new Date().getFullYear();

  return [
    makeField({ label: 'Full name', type: 'STRING', autofill: 'NAME' }),
    makeField({ label: 'Email', type: 'EMAIL', autofill: 'EMAIL' }),
    makeField({ label: 'WhatsApp number', type: 'PHONE', placeholder: '10-digit mobile number' }),
    makeField({ label: 'Enrollment / roll number', type: 'STRING' }),
    makeField({ label: 'Department & course', type: 'STRING', placeholder: 'e.g. B.Tech CSE' }),
    makeField({ label: 'Current year of study', type: 'SELECT', options: ['1st year', '2nd year', '3rd year', '4th year', '5th year'] }),
    makeField({ label: 'Passout year', type: 'INTEGER', autofill: 'PASSOUT_YEAR', placeholder: String(year + 2) }),
    makeField({
      label: 'Why do you want to join GDG on Campus TIU?',
      type: 'LONG_TEXT',
      description: 'A few honest sentences are enough.',
    }),
    makeField({
      label: "Tell us about a project, event or piece of work you're proud of",
      type: 'LONG_TEXT',
      description: 'What was it, what was your role, and what did you learn?',
    }),
    makeField({
      label: 'Hours per week you can commit',
      type: 'SELECT',
      options: ['Less than 3 hours', '3–5 hours', '5–8 hours', 'More than 8 hours'],
    }),
    makeField({
      label: 'GitHub profile',
      type: 'URL',
      requiredType: 'CATEGORY',
      requiredCategoryIds: techIds,
      placeholder: 'https://github.com/username',
      description: 'Required for technical teams.',
    }),
    makeField({
      label: 'LinkedIn profile',
      type: 'URL',
      requiredType: 'CATEGORY',
      requiredCategoryIds: techIds,
      placeholder: 'https://linkedin.com/in/username',
      description: 'Required for technical teams.',
    }),
    makeField({
      label: 'Portfolio / work samples',
      type: 'URL',
      requiredType: 'CATEGORY',
      requiredCategoryIds: nonTechIds,
      placeholder: 'Google Drive, Behance, Instagram, YouTube…',
      description: 'Required for non-technical teams. For Google Drive, set sharing to "Anyone with the link can view".',
    }),
    makeField({
      label: 'Resume',
      type: 'URL',
      requiredType: 'OPTIONAL',
      placeholder: 'Google Drive link',
      description: 'Set sharing to "Anyone with the link can view".',
    }),
    makeField({
      label: 'Coding profile (LeetCode / Codeforces / CodeChef)',
      type: 'URL',
      requiredType: 'OPTIONAL',
      description: 'Helpful if you are applying for DSA.',
    }),
    makeField({ label: 'Anything else you would like us to know?', type: 'LONG_TEXT', requiredType: 'OPTIONAL' }),
  ].map((f, i) => ({ ...f, order: i }));
}

export default function EditApplicationPage() {
  const router = useRouter();
  const { id } = useParams() as { id: string };
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [startAt, setStartAt] = useState('');
  const [endAt, setEndAt] = useState('');
  const [whatsappGroupLink, setWhatsappGroupLink] = useState('');
  const [fields, setFields] = useState<ApplicationField[]>([]);
  const [categories, setCategories] = useState<Category[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [initialFetchDone, setInitialFetchDone] = useState(false);

  useEffect(() => {
    Promise.all([
      fetch('/api/admin/domain-categories').then((res) => res.json()),
      fetch(`/api/applications/${id}`).then((res) => res.json()),
    ]).then(([catData, appData]) => {
      if (Array.isArray(catData)) setCategories(catData);
      if (appData.app && appData.version) {
        setTitle(appData.app.title);
        setDescription(appData.app.description || '');
        // For local datetime, convert ISO to local manually or just use substring of local offset
        const sDate = new Date(appData.app.startAt);
        setStartAt(new Date(sDate.getTime() - sDate.getTimezoneOffset() * 60000).toISOString().slice(0, 16));
        const eDate = new Date(appData.app.endAt);
        setEndAt(new Date(eDate.getTime() - eDate.getTimezoneOffset() * 60000).toISOString().slice(0, 16));
        setWhatsappGroupLink(appData.app.whatsappGroupLink || '');
        setFields(appData.version.fields || []);
      }
      setInitialFetchDone(true);
    });
  }, [id]);

  const addField = () => setFields((fs) => [...fs, makeField({ order: fs.length })]);

  const loadRecommended = () => {
    if (fields.length > 0 && !confirm('Replace the current fields with the recommended form?')) return;
    if (!title) setTitle(`Core Team Recruitment ${new Date().getFullYear()}`);
    if (!description) {
      setDescription(
        'Join the core team of GDG on Campus TIU. Pick one or more teams, tell us about yourself and share your work. Shortlisted applicants will be contacted by email for an interview.',
      );
    }
    setFields(recommendedFields(categories));
  };

  const removeField = (id: string) => setFields((fs) => fs.filter((f) => f.id !== id));

  const updateField = (id: string, updates: Partial<ApplicationField>) =>
    setFields((fs) =>
      fs.map((f) => {
        if (f.id !== id) return f;
        const next = { ...f, ...updates };
        // Keep the key in sync with the label until an admin edits the key by hand
        if (updates.label !== undefined && (f.key === '' || f.key === slugify(f.label))) next.key = slugify(updates.label);
        if (updates.requiredType) next.required = updates.requiredType === 'ALL';
        return next;
      }),
    );

  const moveField = (index: number, delta: number) =>
    setFields((fs) => {
      const target = index + delta;
      if (target < 0 || target >= fs.length) return fs;
      const copy = [...fs];
      [copy[index], copy[target]] = [copy[target], copy[index]];
      return copy;
    });

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');

    if (fields.length === 0) return setError('Add at least one field.');
    const badSelect = fields.find((f) => f.type === 'SELECT' && (f.options ?? []).filter(Boolean).length < 2);
    if (badSelect) return setError(`"${badSelect.label || 'Dropdown field'}" needs at least two options.`);
    const badCategory = fields.find((f) => f.requiredType === 'CATEGORY' && !f.requiredCategoryIds?.length);
    if (badCategory) return setError(`Pick at least one category for "${badCategory.label}".`);
    if (new Date(endAt) <= new Date(startAt)) return setError('End time must be after the start time.');

    setLoading(true);
    try {
      const res = await fetch(`/api/admin/applications/${id}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          title,
          description,
          domainIds: [], // empty = open to every team
          startAt: new Date(startAt).toISOString(),
          endAt: new Date(endAt).toISOString(),
          whatsappGroupLink: whatsappGroupLink || undefined,
          fields: fields.map((f, i) => ({
            ...f,
            order: i,
            options: f.type === 'SELECT' ? (f.options ?? []).map((o) => o.trim()).filter(Boolean) : undefined,
          })),
        }),
      });

      if (!res.ok) throw new Error(await readError(res));

      router.push('/admin/applications');
    } catch (err: any) {
      setError(err.message || 'Something went wrong');
    } finally {
      setLoading(false);
    }
  };

  const inputClass =
    'mt-1 block w-full rounded-md border-gray-300 shadow-sm focus:border-blue-500 p-2 border text-sm text-gray-900 bg-white';

  if (!initialFetchDone) {
    return <div className="p-8">Loading application data...</div>;
  }

  return (
    <div className="max-w-4xl mx-auto p-8">
      <h1 className="text-2xl font-bold mb-6">Edit Application</h1>

      {error && <div className="bg-red-50 text-red-600 p-4 rounded mb-6">{error}</div>}

      <form onSubmit={handleSubmit} className="space-y-8">
        <div className="bg-white p-6 rounded-lg shadow-sm border border-gray-200 space-y-4">
          <h2 className="text-lg font-semibold border-b pb-2">Application Details</h2>

          <div>
            <label className="block text-sm font-medium text-gray-700" htmlFor="app-title">Title</label>
            <input id="app-title" type="text" required value={title} onChange={(e) => setTitle(e.target.value)} className={inputClass} />
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700" htmlFor="app-description">Description</label>
            <textarea id="app-description" value={description} onChange={(e) => setDescription(e.target.value)} className={inputClass} rows={3} />
          </div>

          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-medium text-gray-700" htmlFor="app-start">Opens at</label>
              <input id="app-start" type="datetime-local" required value={startAt} onChange={(e) => setStartAt(e.target.value)} className={inputClass} />
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700" htmlFor="app-end">Closes at</label>
              <input id="app-end" type="datetime-local" required value={endAt} onChange={(e) => setEndAt(e.target.value)} className={inputClass} />
            </div>
          </div>
          <div>
            <label className="block text-sm font-medium text-gray-700" htmlFor="app-whatsapp">WhatsApp Group Link (for shortlisted candidates)</label>
            <input id="app-whatsapp" type="url" value={whatsappGroupLink} onChange={(e) => setWhatsappGroupLink(e.target.value)} placeholder="https://chat.whatsapp.com/..." className={inputClass} />
          </div>
          <p className="text-xs text-gray-500">Open to every team. Applicants choose their teams on the form.</p>
        </div>

        <div className="bg-white p-6 rounded-lg shadow-sm border border-gray-200 space-y-4">
          <div className="flex flex-wrap gap-2 justify-between items-center border-b pb-2">
            <h2 className="text-lg font-semibold">Form Fields ({fields.length})</h2>
            <div className="flex gap-2">
              <button type="button" onClick={loadRecommended} className="flex items-center text-sm bg-purple-50 text-purple-700 px-3 py-1 rounded hover:bg-purple-100">
                <Sparkles size={16} className="mr-1" /> Load recommended form
              </button>
              <button type="button" onClick={addField} className="flex items-center text-sm bg-blue-50 text-blue-600 px-3 py-1 rounded hover:bg-blue-100">
                <Plus size={16} className="mr-1" /> Add field
              </button>
            </div>
          </div>

          {fields.map((field, index) => (
            <div key={field.id} className="p-4 border border-gray-200 rounded-md bg-gray-50">
              <div className="flex items-center justify-between mb-3">
                <span className="text-xs font-semibold text-gray-500">Field {index + 1}</span>
                <div className="flex gap-1">
                  <button type="button" onClick={() => moveField(index, -1)} disabled={index === 0} className="p-1 text-gray-500 hover:text-gray-900 disabled:opacity-30" aria-label="Move up">
                    <ArrowUp size={16} />
                  </button>
                  <button type="button" onClick={() => moveField(index, 1)} disabled={index === fields.length - 1} className="p-1 text-gray-500 hover:text-gray-900 disabled:opacity-30" aria-label="Move down">
                    <ArrowDown size={16} />
                  </button>
                  <button type="button" onClick={() => removeField(field.id)} className="p-1 text-red-500 hover:text-red-700" aria-label="Remove field">
                    <Trash2 size={16} />
                  </button>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div className="col-span-2">
                  <label className="block text-xs font-medium text-gray-700" htmlFor={`${field.id}-f1`}>Question / label</label>
                  <input id={`${field.id}-f1`} type="text" required value={field.label} onChange={(e) => updateField(field.id, { label: e.target.value })} placeholder="e.g. GitHub profile" className={inputClass} />
                </div>
                <div>
                  <label className="block text-xs font-medium text-gray-700" htmlFor={`${field.id}-f2`}>Answer type</label>
                  <select id={`${field.id}-f2`} value={field.type} onChange={(e) => updateField(field.id, { type: e.target.value as ApplicationFieldType })} className={inputClass}>
                    {TYPE_OPTIONS.map((t) => (
                      <option key={t.value} value={t.value}>{t.label}</option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-medium text-gray-700" htmlFor={`${field.id}-f3`}>Pre-fill from profile</label>
                  <select id={`${field.id}-f3`} value={field.autofill} onChange={(e) => updateField(field.id, { autofill: e.target.value as AutofillSource })} className={inputClass}>
                    <option value="NONE">None</option>
                    <option value="NAME">Name (short text)</option>
                    <option value="EMAIL">Email (email)</option>
                    <option value="PASSOUT_YEAR">Passout year (number)</option>
                  </select>
                </div>

                {field.type === 'SELECT' && (
                  <div className="col-span-2">
                    <label className="block text-xs font-medium text-gray-700" htmlFor={`${field.id}-f4`}>Dropdown options (one per line)</label>
                    <textarea id={`${field.id}-f4`}
                      rows={4}
                      value={(field.options ?? []).join('\n')}
                      onChange={(e) => updateField(field.id, { options: e.target.value.split('\n') })}
                      placeholder={'1st year\n2nd year\n3rd year'}
                      className={inputClass}
                    />
                  </div>
                )}

                <div>
                  <label className="block text-xs font-medium text-gray-700" htmlFor={`${field.id}-f5`}>Help text (optional)</label>
                  <input id={`${field.id}-f5`} type="text" value={field.description ?? ''} onChange={(e) => updateField(field.id, { description: e.target.value })} className={inputClass} />
                </div>
                <div>
                  <label className="block text-xs font-medium text-gray-700" htmlFor={`${field.id}-f6`}>Placeholder (optional)</label>
                  <input id={`${field.id}-f6`} type="text" value={field.placeholder ?? ''} onChange={(e) => updateField(field.id, { placeholder: e.target.value })} className={inputClass} />
                </div>

                <div className="col-span-2 flex flex-col gap-2">
                  <label className="block text-xs font-medium text-gray-700" htmlFor={`${field.id}-f7`}>Required?</label>
                  <select id={`${field.id}-f7`} value={field.requiredType} onChange={(e) => updateField(field.id, { requiredType: e.target.value as FieldRequirementType })} className={`${inputClass} sm:w-1/2`}>
                    <option value="ALL">Required for everyone</option>
                    <option value="CATEGORY">Required only for some categories</option>
                    <option value="OPTIONAL">Optional</option>
                  </select>

                  {field.requiredType === 'CATEGORY' && (
                    <div className="mt-2 p-3 bg-white border rounded">
                      <p className="text-xs font-medium text-gray-700 mb-2">Required when the applicant picks a team in:</p>
                      <div className="space-y-2">
                        {categories.map((c) => (
                          <label key={c._id} className="flex items-center gap-2 text-sm text-gray-900">
                            <input
                              type="checkbox"
                              checked={field.requiredCategoryIds?.includes(c._id) ?? false}
                              onChange={(e) => {
                                const current = field.requiredCategoryIds || [];
                                updateField(field.id, {
                                  requiredCategoryIds: e.target.checked ? [...current, c._id] : current.filter((id) => id !== c._id),
                                });
                              }}
                              className="h-4 w-4 rounded border-gray-300"
                            />
                            {c.name}
                          </label>
                        ))}
                      </div>
                    </div>
                  )}
                </div>
              </div>
            </div>
          ))}

          {fields.length === 0 && (
            <p className="text-gray-500 text-center py-4 text-sm">
              No fields yet. Use <b>Load recommended form</b> for the standard recruitment form, or add fields one by one.
            </p>
          )}
        </div>

        <div className="flex justify-end">
          <button type="submit" disabled={loading} className="bg-blue-600 text-white px-6 py-2 rounded shadow hover:bg-blue-700 disabled:opacity-50">
            {loading ? 'Saving…' : 'Save Changes'}
          </button>
        </div>
      </form>
    </div>
  );
}
