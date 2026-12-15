import { useState, useRef, useEffect } from 'react';
import { supabase } from '../supabaseClient';
import NoteCard from './NoteCard';
import NewNoteBox from './NewNoteBox';
import EditNoteModal from './EditNoteModal';
import HistoryModal from './HistoryModal';
import { downloadNoteAsTxt } from '../utils/noteHelpers';

export default function MainArea({
  notes,
  fetchNotes,
  selectedCategory,
  allLabels,
  searchQuery,
  viewMode,
  customNoteBgs,
  setCustomNoteBgs,
  appTheme,
  showToast,
}) {
  const [isNewBoxExpanded, setIsNewBoxExpanded] = useState(false);
  const [editingNote, setEditingNote] = useState(null);
  const [showHistoryModal, setShowHistoryModal] = useState(false);
  const [zoomedImage, setZoomedImage] = useState(null);

  const newNoteBoxRef = useRef(null);
  const editModalRef = useRef(null);
  const prevCat = useRef(selectedCategory);

  const handleOpenNewBox = () => {
    if (!isNewBoxExpanded) {
      setIsNewBoxExpanded(true);
      if (window.innerWidth < 640) window.history.pushState({ noteModal: 'new' }, '');
    }
  };

  const openEditModal = (note) => {
    if (note.is_trashed) return;
    setEditingNote(note);
    if (window.innerWidth < 640) window.history.pushState({ noteModal: 'edit' }, '');
  };

  // Auto-save when switching Sidebar category
  useEffect(() => {
    if (prevCat.current !== selectedCategory) {
      if (isNewBoxExpanded) newNoteBoxRef.current?.saveDirectly();
      if (editingNote) editModalRef.current?.saveDirectly();
      if (window.innerWidth < 640 && window.history.state?.noteModal) {
        window.history.back();
      }
      prevCat.current = selectedCategory;
    }
  }, [selectedCategory, isNewBoxExpanded, editingNote]);

  // Global Keyboard Shortcuts (Esc & N)
  useEffect(() => {
    const handleKeyDown = (e) => {
      if (e.key === 'Escape') {
        if (zoomedImage) { setZoomedImage(null); return; }
        if (showHistoryModal) { setShowHistoryModal(false); return; }
        if (editingNote) { editModalRef.current?.triggerClose(); return; }
        if (isNewBoxExpanded) { newNoteBoxRef.current?.triggerClose(); return; }
      } else if ((e.key === 'n' || e.key === 'N') && !e.ctrlKey && !e.metaKey && !e.altKey) {
        const tag = document.activeElement?.tagName;
        if (
          tag !== 'INPUT' &&
          tag !== 'TEXTAREA' &&
          !editingNote &&
          !isNewBoxExpanded &&
          !showHistoryModal &&
          !zoomedImage &&
          selectedCategory !== 'Trash' &&
          selectedCategory !== 'Archive'
        ) {
          e.preventDefault();
          handleOpenNewBox();
        }
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [showHistoryModal, zoomedImage, editingNote, isNewBoxExpanded, selectedCategory]);

  const handleCopyNote = async (e, noteToCopy) => {
    e.stopPropagation();
    const { data: { session } } = await supabase.auth.getSession();
    await supabase.from('notes').insert([
      {
        title: `${noteToCopy.title} (Copy)`,
        content: noteToCopy.content,
        user_id: session.user.id,
        image_url: noteToCopy.image_url,
        color: noteToCopy.color,
        bg_image_url: noteToCopy.bg_image_url,
        font_family: noteToCopy.font_family,
        text_color: noteToCopy.text_color,
        frame_style: noteToCopy.frame_style,
        labels: noteToCopy.labels,
        is_trashed: false,
        is_archived: false,
        is_checklist: noteToCopy.is_checklist,
        checklist_items: noteToCopy.checklist_items,
        edit_history: [],
      },
    ]);
    fetchNotes();
    if (showToast) showToast('Note duplicated');
  };

  const restoreVersion = (historyItem) => {
    setEditingNote({
      ...editingNote,
      title: historyItem.title,
      content: historyItem.content,
      is_checklist: historyItem.is_checklist,
      checklist_items: historyItem.checklist_items,
    });
    setShowHistoryModal(false);
    if (showToast) showToast('Version restored');
  };

  // Filter & Sort Notes
  let filteredNotes = notes;
  if (selectedCategory === 'Trash') filteredNotes = notes.filter((n) => n.is_trashed);
  else if (selectedCategory === 'Archive') filteredNotes = notes.filter((n) => n.is_archived && !n.is_trashed);
  else {
    filteredNotes = notes.filter((n) => !n.is_trashed && !n.is_archived);
    if (selectedCategory !== 'All Notes') {
      filteredNotes = filteredNotes.filter((n) => n.labels && n.labels.includes(selectedCategory));
    }
  }

  if (searchQuery && searchQuery.trim() !== '') {
    const q = searchQuery.toLowerCase();
    filteredNotes = filteredNotes.filter(
      (n) =>
        (n.title && n.title.toLowerCase().includes(q)) ||
        (n.content && n.content.toLowerCase().includes(q)) ||
        (n.labels && n.labels.some((l) => l.toLowerCase().includes(q)))
    );
  }

  const sortedNotes = [...filteredNotes].sort((a, b) => {
    if (a.is_pinned === b.is_pinned) return 0;
    return a.is_pinned ? -1 : 1;
  });

  let gridClass = 'flex flex-col gap-4 max-w-3xl mx-auto';
  if (viewMode === 'grid') gridClass = 'grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4 sm:gap-5 max-w-7xl mx-auto';
  else if (viewMode === 'compact') gridClass = 'grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 gap-2 sm:gap-3 max-w-7xl mx-auto';

  return (
    <main className="flex-1 flex flex-col bg-transparent h-full overflow-y-auto relative">
      
      {selectedCategory !== 'Trash' && selectedCategory !== 'Archive' && (
        <NewNoteBox
          ref={newNoteBoxRef}
          isExpanded={isNewBoxExpanded}
          onOpen={handleOpenNewBox}
          onCloseComplete={() => setIsNewBoxExpanded(false)}
          fetchNotes={fetchNotes}
          allLabels={allLabels}
          customNoteBgs={customNoteBgs}
          setCustomNoteBgs={setCustomNoteBgs}
          appTheme={appTheme}
          showToast={showToast}
          onZoomImage={setZoomedImage}
          isBlocked={showHistoryModal || !!zoomedImage}
        />
      )}

      <div className="p-4 md:p-8 pt-4">
        {selectedCategory !== 'All Notes' && (
          <h2 className={`text-lg font-bold mb-4 px-2 ${selectedCategory === 'Trash' ? 'text-red-600' : 'text-gray-600'}`}>
            {selectedCategory === 'Trash' ? 'Trash (Recycle Bin)' : selectedCategory}
          </h2>
        )}
        <div className={gridClass}>
          {sortedNotes.map((note) => (
            <NoteCard
              key={note.id}
              note={note}
              fetchNotes={fetchNotes}
              setEditingNote={openEditModal}
              allLabels={allLabels}
              handleCopyNote={handleCopyNote}
              handleDownloadNote={(n) => downloadNoteAsTxt(n, showToast)}
              customNoteBgs={customNoteBgs}
              appTheme={appTheme}
              viewMode={viewMode}
              showToast={showToast}
            />
          ))}
        </div>
      </div>

      <EditNoteModal
        ref={editModalRef}
        editingNote={editingNote}
        setEditingNote={setEditingNote}
        notes={notes}
        fetchNotes={fetchNotes}
        allLabels={allLabels}
        customNoteBgs={customNoteBgs}
        setCustomNoteBgs={setCustomNoteBgs}
        appTheme={appTheme}
        showToast={showToast}
        handleCopyNote={handleCopyNote}
        onOpenHistory={() => setShowHistoryModal(true)}
        onZoomImage={setZoomedImage}
        isHistoryOpen={showHistoryModal}
        onCloseComplete={() => setEditingNote(null)}
      />

      <HistoryModal
        isOpen={showHistoryModal}
        onClose={() => setShowHistoryModal(false)}
        note={editingNote ? notes.find((n) => n.id === editingNote.id) : null}
        onRestore={restoreVersion}
      />

      {zoomedImage && (
        <div className="fixed inset-0 bg-black/85 z-[110] flex items-center justify-center p-4" onClick={() => setZoomedImage(null)}>
          <button
            type="button"
            onClick={() => setZoomedImage(null)}
            className="absolute top-6 right-6 p-3 bg-white/10 hover:bg-white/20 text-white rounded-full transition-colors"
            title="Close"
          >
            <svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" fill="none" stroke="currentColor" strokeWidth="2">
              <path d="M18 6 6 18"/><path d="m6 6 12 12"/>
            </svg>
          </button>
          <img
            src={zoomedImage}
            alt="Zoomed preview"
            className="max-w-full max-h-[90vh] object-contain rounded-lg shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          />
        </div>
      )}
    </main>
  );
}