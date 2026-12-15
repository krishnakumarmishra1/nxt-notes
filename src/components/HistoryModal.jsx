import { formatTime } from '../utils/noteHelpers';

export default function HistoryModal({ isOpen, onClose, note, onRestore }) {
  if (!isOpen || !note) return null;

  const historyList = note.edit_history || [];

  return (
    <div className="fixed inset-0 bg-gray-900/50 flex items-center justify-center p-4 sm:p-8 z-[90] transition-opacity">
      <div className="bg-white sm:rounded-2xl shadow-2xl w-full h-full sm:h-auto sm:max-h-[85vh] sm:max-w-2xl p-4 sm:p-6 relative flex flex-col">
        <div className="flex justify-between items-center mb-6 border-b border-gray-100 pb-4">
          <h2 className="text-xl font-bold text-gray-900">Version History</h2>
          <button
            type="button"
            onClick={onClose}
            className="p-2 text-gray-500 hover:bg-gray-100 rounded-full transition-colors"
            title="Close"
          >
            <svg xmlns="http://www.w3.org/2000/svg" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
              <path d="M18 6 6 18"/><path d="m6 6 12 12"/>
            </svg>
          </button>
        </div>

        <div className="overflow-y-auto pr-2 flex-1 custom-scrollbar space-y-4">
          {historyList.length === 0 ? (
            <p className="text-sm text-gray-500 italic text-center py-4">
              No previous versions available.
            </p>
          ) : (
            historyList.map((historyItem, idx) => (
              <div key={idx} className="p-4 bg-gray-50 rounded-xl border border-gray-200 shadow-sm relative group">
                <p className="text-xs font-bold text-gray-500 mb-2">{formatTime(historyItem.saved_at)}</p>
                <h4 className="font-semibold text-gray-800 mb-1">{historyItem.title || 'Untitled'}</h4>
                <p className="text-sm text-gray-600 line-clamp-3">
                  {historyItem.is_checklist
                    ? historyItem.checklist_items?.map((i) => i.text).join(', ')
                    : historyItem.content}
                </p>
                <button
                  type="button"
                  onClick={() => onRestore(historyItem)}
                  className="absolute top-4 right-4 bg-blue-100 text-blue-700 px-3 py-1.5 rounded-lg text-xs font-bold opacity-0 group-hover:opacity-100 transition-opacity hover:bg-blue-200"
                >
                  Restore This
                </button>
              </div>
            ))
          )}
        </div>
      </div>
    </div>
  );
}