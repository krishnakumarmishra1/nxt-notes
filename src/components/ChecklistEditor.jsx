export default function ChecklistEditor({ items, setItems, fontClass, textColor, highlightClass, textSizeClass = 'text-base sm:text-lg' }) {
  const updateItem = (id, text, is_completed) => {
    setItems(items.map((item) => (item.id === id ? { ...item, text, is_completed } : item)));
  };

  const removeItem = (id) => {
    setItems(items.filter((item) => item.id !== id));
  };

  const addItem = () => {
    setItems([...items, { id: crypto.randomUUID(), text: '', is_completed: false }]);
  };

  return (
    <div className="flex flex-col flex-1 gap-2 mt-2 w-full overflow-y-auto custom-scrollbar pr-2">
      {items.map((item) => (
        <div key={item.id} className="flex items-center gap-3 w-full group shrink-0">
          <input
            type="checkbox"
            checked={item.is_completed}
            onChange={(e) => updateItem(item.id, item.text, e.target.checked)}
            className="w-5 h-5 cursor-pointer text-blue-600 rounded-md border-2 border-gray-400"
          />
          <input
            type="text"
            style={{ color: item.is_completed ? '#9ca3af' : textColor }}
            value={item.text}
            onChange={(e) => updateItem(item.id, e.target.value, item.is_completed)}
            placeholder="List item"
            className={`flex-1 bg-transparent outline-none font-bold ${textSizeClass} ${item.is_completed ? 'line-through opacity-70' : ''} ${fontClass} ${highlightClass}`}
            autoFocus={item.text === ''}
          />
          <button
            type="button"
            onClick={() => removeItem(item.id)}
            className="text-gray-400 hover:text-red-500 opacity-0 group-hover:opacity-100 transition-opacity p-1"
            title="Remove item"
          >
            <svg xmlns="http://www.w3.org/2000/svg" width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5">
              <path d="M18 6 6 18"/><path d="m6 6 12 12"/>
            </svg>
          </button>
        </div>
      ))}
      <div className="flex items-center gap-3 mt-1 opacity-70 hover:opacity-100 transition-opacity border-t border-black/10 pt-2 shrink-0">
        <span className="text-2xl text-gray-500 leading-none pb-1 font-bold">+</span>
        <input
          type="text"
          style={{ color: textColor }}
          placeholder="List item"
          onFocus={addItem}
          value=""
          onChange={() => {}}
          className={`flex-1 bg-transparent outline-none font-bold ${textSizeClass} ${fontClass} ${highlightClass}`}
        />
      </div>
    </div>
  );
}