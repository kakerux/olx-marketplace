// FrontEnd/src/components/AiAssistant.jsx
//
// The mint "AI listing assistant" card next to the form.
// Props:
//   canSuggest   true once a category is chosen
//   loading      true while waiting for the server
//   error        error text, or ''
//   suggestions  { price, title, description, photoTip } or null
//   onGenerate   called by "Get suggestions"
//   onApply      called by "Apply suggestions"

import { errorClass } from './formStyles';

const rupee = (n) => `\u20B9 ${Number(n).toLocaleString('en-IN')}`;

const AiAssistant = ({ canSuggest, loading, error, suggestions, onGenerate, onApply }) => (
  <aside className="flex w-full flex-col gap-3 rounded-xl border-2 border-brand bg-mint p-5 lg:sticky lg:top-4 lg:w-[360px] lg:flex-none">
    <h2 className="text-[22px] font-bold">AI listing assistant</h2>
    <p className="text-[13px] text-muted">Based on your photos and details</p>

    {error && (
      <p role="alert" className={errorClass}>
        {error}
      </p>
    )}

    {!suggestions && (
      <p className="text-sm text-muted">
        {canSuggest
          ? 'Fill in a few details, then select Get suggestions.'
          : 'Choose a category first. The assistant uses it to find similar ads.'}
      </p>
    )}

    {suggestions && (
      <>
        <div className="flex flex-col gap-1.5">
          <h3 className="text-base font-bold">Suggested price</h3>
          {suggestions.price ? (
            <>
              <div>
                <span className="inline-block rounded-full bg-brand px-3 py-1 text-[13px] font-bold text-white">
                  {rupee(suggestions.price.min)} - {rupee(suggestions.price.max)}
                </span>
              </div>
              <p className="text-[13px] text-muted">From {suggestions.price.sampleSize} similar ads</p>
            </>
          ) : (
            <p className="text-[13px] text-muted">Not enough similar ads yet to suggest a price.</p>
          )}
        </div>

        <div>
          <h3 className="text-base font-bold">Suggested title</h3>
          <p className="text-sm">{suggestions.title || 'Your title looks good.'}</p>
        </div>

        <div>
          <h3 className="text-base font-bold">Draft description</h3>
          <p className="text-[13px] whitespace-pre-line text-muted">{suggestions.description}</p>
        </div>

        <div className="rounded-xl border border-butter-line bg-butter p-3">
          <h3 className="text-base font-bold">Photo tip</h3>
          <p className="text-[13px] text-[#5a4a0f]">{suggestions.photoTip}</p>
        </div>
      </>
    )}

    <button
      type="button"
      onClick={onGenerate}
      disabled={!canSuggest || loading}
      className="min-h-11 cursor-pointer rounded-lg border-2 border-brand bg-white font-bold text-brand hover:bg-white/70 disabled:cursor-not-allowed disabled:opacity-60"
    >
      {loading ? 'Getting suggestions...' : 'Get suggestions'}
    </button>
    <button
      type="button"
      onClick={onApply}
      disabled={!suggestions}
      className="min-h-11 cursor-pointer rounded-lg bg-brand font-bold text-white hover:bg-brand-dark disabled:cursor-not-allowed disabled:opacity-60"
    >
      Apply suggestions
    </button>
    {suggestions && (
      <p className="text-[12px] text-muted">
        Apply fills in the title, description and price. You can still edit them.
      </p>
    )}
  </aside>
);

export default AiAssistant;