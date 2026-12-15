export default function AIDrawer({
  isOpen,
  onClose,
  isLoading,
  actionType, // 'labels' | 'summary' | 'polish'
  result,
  error,
  onApplyResult,
  onRunInBackground,
  onCancel,
}) {
  if (!isOpen) return null;

  return (
    <div className="w-full sm:w-80 shrink-0 border-t sm:border-t-0 sm:border-l border-black/10 bg-white/95 sm:bg-white/80 backdrop-blur-2xl flex flex-col h-72 sm:h-full z-40 transition-all shadow-xl sm:shadow-none">
      
      {/* Header */}
      <div className="p-3.5 border-b border-black/5 flex items-center justify-between shrink-0 bg-white/40">
        <div className="flex items-center gap-2">
          <span className="p-1.5 bg-gradient-to-tr from-purple-600 to-indigo-600 text-white rounded-lg text-xs shadow-sm">
            ✨
          </span>
          <span className="text-xs font-bold text-gray-900 uppercase tracking-wider">
            AI Assistant
          </span>
        </div>
        <button
          type="button"
          onClick={onClose}
          className="text-gray-400 hover:text-gray-700 p-1 rounded-full hover:bg-black/5 transition-colors"
          title="Close AI panel"
        >
          <svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5">
            <path d="M18 6 6 18"/><path d="m6 6 12 12"/>
          </svg>
        </button>
      </div>

      {/* Body */}
      <div className="flex-1 overflow-y-auto p-4 custom-scrollbar text-xs">
        
        {/* Loading State with Run in Background button */}
        {isLoading && (
          <div className="flex flex-col items-center justify-center h-full text-center py-6">
            <div className="relative mb-3">
              <svg className="animate-spin h-7 w-7 text-indigo-600" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24">
                <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle>
                <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
              </svg>
            </div>
            <p className="font-bold text-gray-800 mb-1">
              {actionType === 'labels' && 'Analyzing note for Smart Labels...'}
              {actionType === 'summary' && 'Generating concise summary...'}
              {actionType === 'polish' && 'Polishing grammar and tone...'}
            </p>
            <p className="text-[11px] text-gray-400 mb-4">
              You can keep reading or editing your note on the left.
            </p>

            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={onRunInBackground}
                className="px-3 py-1.5 bg-indigo-50 text-indigo-700 hover:bg-indigo-100 rounded-lg font-bold text-[11px] transition-colors shadow-sm"
              >
                Run in Background
              </button>
              <button
                type="button"
                onClick={onCancel}
                className="px-3 py-1.5 text-gray-500 hover:bg-gray-100 rounded-lg font-semibold text-[11px]"
              >
                Cancel
              </button>
            </div>
          </div>
        )}

        {/* Error State */}
        {!isLoading && error && (
          <div className="p-3 bg-red-50 text-red-700 border border-red-200 rounded-xl my-2">
            <p className="font-bold mb-1">AI Request Failed</p>
            <p className="text-[11px] opacity-80">{error}</p>
          </div>
        )}

        {/* Success / Result View */}
        {!isLoading && result && (
          <div className="space-y-3">
            <div className="flex items-center justify-between pb-1 border-b border-black/5">
              <span className="font-bold text-gray-700 uppercase tracking-wider text-[10px]">
                {actionType === 'labels' && 'Suggested Smart Labels'}
                {actionType === 'summary' && 'Note Summary'}
                {actionType === 'polish' && 'Polished Version'}
              </span>
            </div>

            {/* Labels Result */}
            {actionType === 'labels' && Array.isArray(result) && (
              <div className="flex flex-wrap gap-1.5 py-2">
                {result.map((tag) => (
                  <span
                    key={tag}
                    className="px-2.5 py-1 bg-gradient-to-r from-purple-100 to-indigo-100 text-indigo-900 border border-indigo-200 rounded-full font-bold text-xs"
                  >
                    🏷️ {tag}
                  </span>
                ))}
              </div>
            )}

            {/* Summary or Polish Text Result */}
            {(actionType === 'summary' || actionType === 'polish') && (
              <div className="bg-gray-50/90 border border-gray-200 rounded-xl p-3 font-medium text-gray-800 leading-relaxed whitespace-pre-wrap select-text">
                {result}
              </div>
            )}

            {/* Action Buttons */}
            <div className="pt-2 flex items-center gap-2">
              <button
                type="button"
                onClick={onApplyResult}
                className="flex-1 py-2 bg-gradient-to-r from-purple-600 to-indigo-600 hover:opacity-90 text-white font-bold rounded-xl shadow-md text-xs transition-transform active:scale-95"
              >
                {actionType === 'labels' && 'Apply Labels'}
                {actionType === 'summary' && 'Append to Note'}
                {actionType === 'polish' && 'Replace Content'}
              </button>
              <button
                type="button"
                onClick={onClose}
                className="px-3 py-2 text-gray-500 hover:bg-gray-100 rounded-xl font-semibold text-xs"
              >
                Dismiss
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}