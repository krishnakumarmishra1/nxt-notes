import { useState, useEffect } from 'react';
import { supabase } from './supabaseClient';
import TopBar from './components/TopBar';
import Sidebar from './components/Sidebar';
import MainArea from './components/MainArea';
import Auth from './components/Auth';
import SettingsModal from './components/SettingsModal';

function App() {
  const [session, setSession] = useState(null);
  const [notes, setNotes] = useState([]);
  const [selectedCategory, setSelectedCategory] = useState('All Notes');
  const [appTheme, setAppTheme] = useState(localStorage.getItem('nxt-app-theme') || '#f9fafb');
  const [isSidebarOpen, setIsSidebarOpen] = useState(() => 
    typeof window !== 'undefined' ? window.innerWidth >= 640 : true
  );
  const [searchQuery, setSearchQuery] = useState('');
  const [viewMode, setViewMode] = useState('grid'); 
  const [isSettingsOpen, setIsSettingsOpen] = useState(false);
  const [customNoteBgs, setCustomNoteBgs] = useState(JSON.parse(localStorage.getItem('nxt-custom-note-bgs')) || []);
  const [toast, setToast] = useState(null);

  // GLOBAL BACKGROUND AI TASK STATE
  const [bgAITask, setBgAITask] = useState(null); 
  // format: { noteId, noteTitle, actionType, status: 'running' | 'completed' | 'error', result, error, cancelFn }

  const showToast = (message, type = 'info') => {
    setToast({ message, type });
    setTimeout(() => setToast(null), 3000);
  };

  useEffect(() => {
    supabase.auth.getSession().then(({ data: { session } }) => {
      setSession(session);
      if (session) fetchNotes();
    });

    const { data: { subscription } } = supabase.auth.onAuthStateChange((_event, session) => {
      setSession(session);
      if (session) fetchNotes();
    });
    return () => subscription.unsubscribe();
  }, []);

  const fetchNotes = async () => {
    const { data, error } = await supabase.from('notes').select('*').order('created_at', { ascending: false });
    if (!error && data) setNotes(data);
  };

  if (!session) return <Auth />;

  const uniqueLabels = Array.from(new Set(notes.flatMap(note => note.labels || [])));

  const handleCategorySelect = (category) => {
    setSelectedCategory(category);
    if (window.innerWidth < 640) {
      setIsSidebarOpen(false);
    }
  };

  // बैकग्राउंड में तैयार हुए AI रिस्पॉन्स को सीधे डेटाबेस में सेव करना
  const applyBgAIResult = async () => {
    if (!bgAITask || !bgAITask.result) return;
    const { noteId, actionType, result } = bgAITask;

    const noteToUpdate = notes.find(n => n.id === noteId);
    if (!noteToUpdate) {
      showToast("Note no longer exists", "error");
      setBgAITask(null);
      return;
    }

    try {
      if (actionType === 'labels' && Array.isArray(result)) {
        const merged = [...new Set([...(noteToUpdate.labels || []), ...result])];
        await supabase.from('notes').update({ labels: merged }).eq('id', noteId);
        showToast(`Applied ${result.length} Smart Label(s)!`);
      } else if (actionType === 'summary') {
        const updated = noteToUpdate.content ? `${noteToUpdate.content}\n\n--- AI Summary ---\n${result}` : result;
        await supabase.from('notes').update({ content: updated }).eq('id', noteId);
        showToast("Summary added to note!");
      } else if (actionType === 'polish') {
        await supabase.from('notes').update({ content: result }).eq('id', noteId);
        showToast("Grammar and tone updated!");
      }
      fetchNotes();
    } catch {
      showToast("Failed to apply AI changes", "error");
    } finally {
      setBgAITask(null);
    }
  };

  return (
    <div className="flex flex-col h-screen w-full font-sans overflow-hidden transition-colors duration-500" style={{ background: appTheme }}>
      <TopBar 
        toggleSidebar={() => setIsSidebarOpen(!isSidebarOpen)} 
        searchQuery={searchQuery} setSearchQuery={setSearchQuery}
        viewMode={viewMode} setViewMode={setViewMode}
        openSettings={() => setIsSettingsOpen(true)}
      />
      <div className="flex flex-1 overflow-hidden relative">
        
        {isSidebarOpen && (
          <div 
            className="absolute inset-0 bg-gray-900/40 z-[90] sm:hidden" 
            onClick={() => setIsSidebarOpen(false)} 
          />
        )}

        <Sidebar 
          isOpen={isSidebarOpen} 
          toggleSidebar={() => setIsSidebarOpen(false)}
          uniqueLabels={uniqueLabels} 
          selectedCategory={selectedCategory} 
          setSelectedCategory={handleCategorySelect} 
          setAppTheme={setAppTheme} 
        />
        
        <MainArea 
          notes={notes} fetchNotes={fetchNotes} selectedCategory={selectedCategory} allLabels={uniqueLabels}
          searchQuery={searchQuery} viewMode={viewMode}
          customNoteBgs={customNoteBgs} setCustomNoteBgs={setCustomNoteBgs}
          appTheme={appTheme} showToast={showToast}
          bgAITask={bgAITask} setBgAITask={setBgAITask} // Background task passed down
        />
      </div>

      {isSettingsOpen && (
        <SettingsModal 
          onClose={() => setIsSettingsOpen(false)} allLabels={uniqueLabels} fetchNotes={fetchNotes}
          customNoteBgs={customNoteBgs} setCustomNoteBgs={setCustomNoteBgs}
        />
      )}

      {/* GLOBAL FLOATING BACKGROUND AI TASK WIDGET */}
      {bgAITask && (
        <div className="fixed bottom-6 right-6 z-[160] max-w-sm w-full bg-white/95 backdrop-blur-2xl border border-indigo-200/80 p-3.5 rounded-2xl shadow-2xl flex items-center justify-between gap-3 animate-slide-up">
          <div className="flex items-center gap-3 overflow-hidden">
            {bgAITask.status === 'running' ? (
              <div className="shrink-0 p-2 bg-indigo-50 text-indigo-600 rounded-xl">
                <svg className="animate-spin h-5 w-5" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24">
                  <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle>
                  <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
                </svg>
              </div>
            ) : bgAITask.status === 'completed' ? (
              <div className="shrink-0 p-2 bg-green-50 text-green-600 rounded-xl text-lg">
                ✨
              </div>
            ) : (
              <div className="shrink-0 p-2 bg-red-50 text-red-600 rounded-xl text-lg">
                ⚠️
              </div>
            )}

            <div className="overflow-hidden">
              <p className="text-xs font-bold text-gray-900 truncate">
                {bgAITask.status === 'running' && `AI Processing: ${bgAITask.actionType}`}
                {bgAITask.status === 'completed' && `AI Ready for: ${bgAITask.noteTitle}`}
                {bgAITask.status === 'error' && 'AI Task Failed'}
              </p>
              <p className="text-[11px] text-gray-500 truncate">
                {bgAITask.status === 'running' && `Working on "${bgAITask.noteTitle}"...`}
                {bgAITask.status === 'completed' && 'Click Apply to update note directly'}
                {bgAITask.status === 'error' && (bgAITask.error || 'Server error')}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-1.5 shrink-0">
            {bgAITask.status === 'completed' && (
              <button
                type="button"
                onClick={applyBgAIResult}
                className="px-3 py-1.5 bg-gradient-to-r from-purple-600 to-indigo-600 text-white font-bold text-xs rounded-xl shadow-md hover:opacity-90 active:scale-95 transition-all"
              >
                Apply
              </button>
            )}
            <button
              type="button"
              onClick={() => {
                if (bgAITask.cancelFn) bgAITask.cancelFn();
                setBgAITask(null);
              }}
              className="p-1.5 text-gray-400 hover:text-gray-700 hover:bg-gray-100 rounded-xl transition-colors"
              title="Dismiss"
            >
              <svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5">
                <path d="M18 6 6 18"/><path d="m6 6 12 12"/>
              </svg>
            </button>
          </div>
        </div>
      )}

      {toast && (
        <div className={`fixed bottom-6 left-1/2 -translate-x-1/2 sm:left-auto sm:right-6 sm:translate-x-0 z-[170] px-5 py-3 rounded-xl shadow-2xl font-bold text-sm text-white transition-all flex items-center gap-2 ${toast.type === 'error' ? 'bg-red-600' : 'bg-gray-900'}`}>
          <span>{toast.message}</span>
        </div>
      )}
    </div>
  );
}

export default App;