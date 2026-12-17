import { useState, useRef, useEffect } from 'react';
import { supabase } from '../supabaseClient';
import imageCompression from 'browser-image-compression';
import NoteCard from './NoteCard';
import NoteToolbar from './NoteToolbar';
import EditNoteModal from './EditNoteModal';
import ChecklistEditor from './ChecklistEditor';
import { formatTime, getBgStyle, getTextSizeClasses, downloadNoteAsTxt, generateSmartTags } from '../utils/noteHelpers';

export default function MainArea({ notes, fetchNotes, selectedCategory, allLabels, searchQuery, viewMode, customNoteBgs, setCustomNoteBgs, appTheme, showToast }) {
  const isLabelView = selectedCategory !== 'All Notes' && selectedCategory !== 'Trash' && selectedCategory !== 'Archive';

  const [title, setTitle] = useState('');
  const [content, setContent] = useState('');
  const [newColor, setNewColor] = useState('');
  const [newTextColor, setNewTextColor] = useState('#111827');
  const [newTextSize, setNewTextSize] = useState('md');
  const [previewSizeNew, setPreviewSizeNew] = useState(null);
  const [newBgImage, setNewBgImage] = useState('');
  const [newFont, setNewFont] = useState('font-sans');
  const [previewFontNew, setPreviewFontNew] = useState(null);
  const [newShape, setNewShape] = useState('shape-rounded');
  const [newLabels, setNewLabels] = useState(() => (isLabelView ? [selectedCategory] : []));
  const [isNewChecklist, setIsNewChecklist] = useState(false);
  const [newChecklistItems, setNewChecklistItems] = useState([]);
  const [imageFile, setImageFile] = useState(null);
  const [imagePreview, setImagePreview] = useState(null);
  const [isSaving, setIsSaving] = useState(false);
  const [isUploadingBg, setIsUploadingBg] = useState(false);
  const [isNewBoxExpanded, setIsNewBoxExpanded] = useState(false);
  const [isToolbarMenuOpen, setIsToolbarMenuOpen] = useState(false);

  const [newHistory, setNewHistory] = useState([{ title: '', content: '' }]);
  const [newHistoryIndex, setNewHistoryIndex] = useState(0);

  const [editingNote, setEditingNote] = useState(null);
  const [showHistoryModal, setShowHistoryModal] = useState(false);
  const [zoomedImage, setZoomedImage] = useState(null);

  const fileInputRef = useRef(null);
  const newNoteRef = useRef(null);
  const editModalRef = useRef(null);

  useEffect(() => {
    setNewLabels(isLabelView ? [selectedCategory] : []);
  }, [selectedCategory, isLabelView]);

  const handleNewChange = (field, value) => {
    if (field === 'title') setTitle(value);
    if (field === 'content') setContent(value);
    const updatedHistory = newHistory.slice(0, newHistoryIndex + 1);
    updatedHistory.push({ title: field === 'title' ? value : title, content: field === 'content' ? value : content });
    setNewHistory(updatedHistory);
    setNewHistoryIndex(updatedHistory.length - 1);
  };

  const undoNew = () => {
    if (newHistoryIndex > 0) {
      const prev = newHistory[newHistoryIndex - 1];
      setTitle(prev.title);
      setContent(prev.content);
      setNewHistoryIndex(newHistoryIndex - 1);
    }
  };

  const redoNew = () => {
    if (newHistoryIndex < newHistory.length - 1) {
      const next = newHistory[newHistoryIndex + 1];
      setTitle(next.title);
      setContent(next.content);
      setNewHistoryIndex(newHistoryIndex + 1);
    }
  };

  const handleToggleNewLabel = (label) => {
    if (newLabels.includes(label)) setNewLabels(newLabels.filter((l) => l !== label));
    else setNewLabels([...newLabels, label]);
  };

  const toggleNewChecklist = () => {
    if (!isNewChecklist) {
      const items = content.split('\n').filter((t) => t.trim() !== '').map((text) => ({ id: crypto.randomUUID(), text, is_completed: false }));
      setNewChecklistItems(items);
      setContent('');
      setIsNewChecklist(true);
    } else {
      const text = newChecklistItems.map((i) => i.text).join('\n');
      setContent(text);
      setNewChecklistItems([]);
      setIsNewChecklist(false);
    }
  };

  const handleNewAutoTag = () => {
    const foundTags = generateSmartTags(title, content, newChecklistItems);
    if (foundTags.length === 0) {
      if (showToast) showToast('No matching smart keywords found in note.', 'error');
      return;
    }
    setNewLabels((prev) => [...new Set([...prev, ...foundTags])]);
    if (showToast) showToast(`${foundTags.length} Smart Label(s) added!`);
  };

  const handleDiscardNewNote = (e) => {
    if (e) {
      e.preventDefault();
      e.stopPropagation();
    }
    setTitle('');
    setContent('');
    setNewColor('');
    setNewTextColor('#111827');
    setNewTextSize('md');
    setPreviewSizeNew(null);
    setNewBgImage('');
    setNewFont('font-sans');
    setPreviewFontNew(null);
    setNewShape('shape-rounded');
    setNewLabels(isLabelView ? [selectedCategory] : []);
    setImageFile(null);
    setImagePreview(null);
    setIsNewChecklist(false);
    setNewChecklistItems([]);
    setNewHistory([{ title: '', content: '' }]);
    setNewHistoryIndex(0);
    setIsNewBoxExpanded(false);
  };

  const handleCustomBgUpload = async (file) => {
    setIsUploadingBg(true);
    try {
      const compressedFile = await imageCompression(file, { maxSizeMB: 0.5, maxWidthOrHeight: 1280 });
      const { data: { session } } = await supabase.auth.getSession();
      const filePath = `${session.user.id}/bg_${Date.now()}.${compressedFile.name.split('.').pop()}`;
      await supabase.storage.from('note-images').upload(filePath, compressedFile);
      const { data } = supabase.storage.from('note-images').getPublicUrl(filePath);

      const publicUrl = data.publicUrl;
      if (!customNoteBgs.includes(publicUrl)) {
        const updatedBgs = [...customNoteBgs, publicUrl];
        setCustomNoteBgs(updatedBgs);
        localStorage.setItem('nxt-custom-note-bgs', JSON.stringify(updatedBgs));
      }

      setNewBgImage(publicUrl);
      setNewColor('');
    } catch {
      alert('Failed to upload background theme.');
    } finally {
      setIsUploadingBg(false);
    }
  };

  const handleAddNote = async (e) => {
    if (e) {
      e.preventDefault();
      e.stopPropagation();
    }
    if (!title.trim() && !content.trim() && newChecklistItems.length === 0 && !imageFile && !newBgImage) {
      setIsNewBoxExpanded(false);
      return;
    }
    setIsSaving(true);
    try {
      const { data: { session } } = await supabase.auth.getSession();
      let uploadedImageUrl = null;
      if (imageFile) {
        const filePath = `${session.user.id}/${Date.now()}.${imageFile.name.split('.').pop()}`;
        await supabase.storage.from('note-images').upload(filePath, imageFile);
        const { data } = supabase.storage.from('note-images').getPublicUrl(filePath);
        uploadedImageUrl = data.publicUrl;
      }

      const finalLabels = isLabelView && !newLabels.includes(selectedCategory)
        ? [...newLabels, selectedCategory]
        : newLabels;

      await supabase.from('notes').insert([{
        title, content, user_id: session.user.id, image_url: uploadedImageUrl,
        color: newColor, bg_image_url: newBgImage, font_family: newFont, text_color: newTextColor, text_size: newTextSize, frame_style: newShape, labels: finalLabels,
        is_trashed: false, is_archived: false, is_checklist: isNewChecklist, checklist_items: newChecklistItems, edit_history: []
      }]);

      handleDiscardNewNote();
      fetchNotes();
    } finally {
      setIsSaving(false);
    }
  };

  useEffect(() => {
    const handleClickOutside = (event) => {
      if (showHistoryModal || isToolbarMenuOpen || zoomedImage) return;
      if (isNewBoxExpanded && newNoteRef.current && !newNoteRef.current.contains(event.target)) {
        handleAddNote();
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, [isNewBoxExpanded, title, content, imageFile, newColor, newTextColor, newTextSize, newBgImage, newFont, newShape, newLabels, isNewChecklist, newChecklistItems, showHistoryModal, isToolbarMenuOpen, zoomedImage]);

  const openEditModal = (note) => {
    if (note.is_trashed) return;
    if (editingNote && editingNote.id !== note.id) {
      editModalRef.current?.flushSave();
    }
    if (window.innerWidth < 640 && window.history.state?.noteModal !== 'edit') {
      window.history.pushState({ noteModal: 'edit' }, '');
    }
    setEditingNote(note);
  };

  const restoreVersion = (historyItem) => {
    if (!editingNote) return;
    setEditingNote({
      ...editingNote,
      title: historyItem.title,
      content: historyItem.content,
      is_checklist: historyItem.is_checklist,
      checklist_items: historyItem.checklist_items,
    });
    setShowHistoryModal(false);
  };

  const handleCopyNote = async (e, noteToCopy) => {
    if (e) e.stopPropagation();
    setIsSaving(true);
    const { data: { session } } = await supabase.auth.getSession();
    await supabase.from('notes').insert([{
      title: `${noteToCopy.title} (Copy)`, content: noteToCopy.content, user_id: session.user.id,
      image_url: noteToCopy.image_url, color: noteToCopy.color, bg_image_url: noteToCopy.bg_image_url, font_family: noteToCopy.font_family, text_color: noteToCopy.text_color, text_size: noteToCopy.text_size || 'md',
      frame_style: noteToCopy.frame_style, labels: noteToCopy.labels, is_trashed: false, is_archived: false,
      is_checklist: noteToCopy.is_checklist, checklist_items: noteToCopy.checklist_items, edit_history: []
    }]);
    fetchNotes();
    setIsSaving(false);
  };

  const handleImageChange = async (e) => {
    const file = e.target.files[0];
    if (!file) return;
    setIsNewBoxExpanded(true);
    setIsUploadingBg(true);
    try {
      const compressedFile = await imageCompression(file, { maxSizeMB: 0.5, maxWidthOrHeight: 1080 });
      setImageFile(compressedFile);
      setImagePreview(URL.createObjectURL(compressedFile));
    } catch {
      alert('Failed to compress image.');
    } finally {
      setIsUploadingBg(false);
    }
  };

  let filteredNotes = notes;
  if (selectedCategory === 'Trash') filteredNotes = notes.filter((n) => n.is_trashed);
  else if (selectedCategory === 'Archive') filteredNotes = notes.filter((n) => n.is_archived && !n.is_trashed);
  else {
    filteredNotes = notes.filter((n) => !n.is_trashed && !n.is_archived);
    if (selectedCategory !== 'All Notes') filteredNotes = filteredNotes.filter((n) => n.labels && n.labels.includes(selectedCategory));
  }

  if (searchQuery && searchQuery.trim() !== '') {
    const q = searchQuery.toLowerCase();
    filteredNotes = filteredNotes.filter((n) => (n.title && n.title.toLowerCase().includes(q)) || (n.content && n.content.toLowerCase().includes(q)) || (n.labels && n.labels.some((l) => l.toLowerCase().includes(q))));
  }

  const sortedNotes = [...filteredNotes].sort((a, b) => {
    if (a.is_pinned === b.is_pinned) return 0;
    return a.is_pinned ? -1 : 1;
  });

  const gridClass = viewMode === 'list'
    ? 'flex flex-col gap-4 max-w-2xl mx-auto'
    : viewMode === 'compact'
    ? 'grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 xl:grid-cols-6 gap-3 max-w-full px-2'
    : 'grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4 items-start';

  const activeFontNew = previewFontNew || newFont;
  const activeNewSizeClasses = getTextSizeClasses(previewSizeNew || newTextSize);
  const newTextHighlight = newBgImage ? 'img-text-highlight' : '';

  return (
    <main className="flex-1 flex flex-col bg-transparent h-full overflow-y-auto relative">

      {selectedCategory !== 'Trash' && selectedCategory !== 'Archive' && (
        <div className="p-4 md:p-8 pb-4">
          <div
            ref={newNoteRef}
            className={`mx-auto group transition-all duration-300 flex flex-col ${isNewBoxExpanded ? 'fixed inset-0 z-[80] sm:relative sm:inset-auto sm:z-[60] sm:max-w-2xl bg-white sm:bg-transparent' : 'relative z-20 max-w-2xl px-2 sm:px-0'}`}
            onClick={() => !isNewBoxExpanded && setIsNewBoxExpanded(true)}
          >
            <div className={`absolute inset-0 z-0 shadow-md transition-all bg-cover bg-center ${newShape} ${isNewBoxExpanded ? 'rounded-none sm:rounded-2xl border-0 sm:border border-gray-300' : 'border border-gray-300 rounded-2xl'}`} style={getBgStyle(newColor, newBgImage)}>
              {newBgImage && <div className={`absolute inset-0 bg-black/20 ${isNewBoxExpanded ? 'rounded-none sm:rounded-2xl' : 'rounded-2xl'}`}></div>}
            </div>

            <div className={`relative z-10 flex flex-col flex-1 h-full ${isNewBoxExpanded ? '' : 'p-4 md:p-5'}`}>
              {isUploadingBg && (
                <div className="absolute inset-0 bg-white/50 backdrop-blur-sm z-[100] flex flex-col items-center justify-center rounded-2xl">
                  <svg className="animate-spin h-8 w-8 text-blue-600 mb-2" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24"><circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle><path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path></svg>
                </div>
              )}

              {isNewBoxExpanded && (
                <div className="sm:hidden flex items-center justify-between px-4 py-3 shrink-0 bg-white/40 backdrop-blur-md border-b border-black/10 z-20 sticky top-0">
                  <button type="button" onClick={handleAddNote} className="flex items-center gap-1 font-bold text-gray-800 bg-white/50 px-3 py-1.5 rounded-lg shadow-sm"><svg xmlns="http://www.w3.org/2000/svg" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5"><path d="m15 18-6-6 6-6" /></svg> Back</button>
                  <span className="text-sm font-bold text-gray-600">{isLabelView ? `New in ${selectedCategory}` : 'New Note'}</span>
                </div>
              )}

              <div className={`flex-1 flex flex-col overflow-y-auto custom-scrollbar ${isNewBoxExpanded ? 'p-4 sm:p-6' : ''}`}>
                {isNewBoxExpanded && <input type="text" style={{ color: newTextColor }} placeholder="Title" value={title} onChange={(e) => handleNewChange('title', e.target.value)} className={`w-full shrink-0 outline-none font-bold placeholder-gray-500 mb-3 bg-transparent px-2 ${activeNewSizeClasses.modalTitle} ${activeFontNew} ${newTextHighlight}`} />}
                {isNewChecklist ? <ChecklistEditor items={newChecklistItems} setItems={setNewChecklistItems} fontClass={activeFontNew} textColor={newTextColor} highlightClass={newTextHighlight} textSizeClass={activeNewSizeClasses.modalBody} /> : <textarea style={{ color: newTextColor }} placeholder={isLabelView ? `Write a note in "${selectedCategory}"...` : 'Write Your NXT Note...'} value={content} onChange={(e) => handleNewChange('content', e.target.value)} className={`w-full outline-none placeholder-gray-600 resize-none bg-transparent font-medium px-2 flex-1 ${isNewBoxExpanded ? 'min-h-[120px] max-h-[60vh]' : 'h-7'} ${activeNewSizeClasses.modalBody} ${activeFontNew} ${newTextHighlight}`} />}
                {imagePreview && (
                  <div className="relative mb-3 mt-3 shrink-0">
                    <img src={imagePreview} className="w-full max-h-60 object-contain rounded-xl bg-black/5 cursor-zoom-in" onClick={() => setZoomedImage(imagePreview)} />
                    <button type="button" onClick={() => { setImageFile(null); setImagePreview(null); }} className="absolute top-2 right-2 bg-gray-900/80 text-white rounded-full p-1.5 hover:bg-red-600"><svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M18 6 6 18" /><path d="m6 6 12 12" /></svg></button>
                  </div>
                )}
                {newLabels.length > 0 && isNewBoxExpanded && <div className="shrink-0 mt-auto pt-4 flex flex-wrap gap-1.5 px-2 mb-2">{newLabels.map((l) => <span key={l} className="bg-gray-900 text-white text-[11px] font-bold px-2.5 py-1 rounded-full shadow-sm">{l}</span>)}</div>}
              </div>

              {isNewBoxExpanded && (
                <div className="shrink-0 bg-white/90 sm:bg-transparent backdrop-blur-xl sm:backdrop-blur-none px-3 py-2 sm:px-4 sm:py-2 sm:mt-2 sm:border-t sm:border-black/10 z-50">
                  <NoteToolbar
                    isEditing={true} appTheme={appTheme}
                    currentFont={newFont} onFontChange={setNewFont} onFontHover={setPreviewFontNew}
                    currentTextSize={newTextSize} onTextSizeChange={setNewTextSize} onTextSizeHover={setPreviewSizeNew}
                    currentShape={newShape} onShapeChange={setNewShape}
                    currentTextColor={newTextColor} onTextColorChange={setNewTextColor}
                    onThemeChange={(theme) => { if (theme.color !== undefined) setNewColor(theme.color); if (theme.bg_image_url !== undefined) setNewBgImage(theme.bg_image_url); }}
                    currentColor={newColor} currentBgImage={newBgImage} onCustomBgUpload={handleCustomBgUpload} customNoteBgs={customNoteBgs}
                    onAddImage={() => fileInputRef.current.click()} onToggleLabel={handleToggleNewLabel} allLabels={allLabels} currentLabels={newLabels} isChecklist={isNewChecklist} onToggleChecklist={toggleNewChecklist} onUndo={undoNew} onRedo={redoNew} canUndo={newHistoryIndex > 0} canRedo={newHistoryIndex < newHistory.length - 1}
                    onDelete={handleDiscardNewNote} deleteLabel="Discard note"
                    onDownload={() => downloadNoteAsTxt({ title, content, is_checklist: isNewChecklist, checklist_items: newChecklistItems, labels: newLabels }, showToast)}
                    onAutoTag={handleNewAutoTag}
                    onClose={() => { setIsNewBoxExpanded(false); handleAddNote(); }}
                    onMenuToggle={setIsToolbarMenuOpen} hasBgImage={!!newBgImage}
                  />
                </div>
              )}
            </div>
            <input type="file" accept="image/*" ref={fileInputRef} onChange={handleImageChange} className="hidden" />
          </div>
        </div>
      )}

      <div className="p-4 md:p-8 pt-4">
        {selectedCategory !== 'All Notes' && <h2 className={`text-lg font-bold mb-4 px-2 ${selectedCategory === 'Trash' ? 'text-red-600' : 'text-gray-600'}`}>{selectedCategory === 'Trash' ? 'Trash (Recycle Bin)' : selectedCategory}</h2>}
        <div className={gridClass}>
          {sortedNotes.map((note) => <NoteCard key={note.id} note={note} fetchNotes={fetchNotes} setEditingNote={openEditModal} allLabels={allLabels} handleCopyNote={handleCopyNote} customNoteBgs={customNoteBgs} appTheme={appTheme} viewMode={viewMode} />)}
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
        onZoomImage={(url) => setZoomedImage(url)}
        isHistoryOpen={showHistoryModal}
        onCloseComplete={() => setEditingNote(null)}
      />

      {showHistoryModal && editingNote && (
        <div className="fixed inset-0 bg-gray-900/60 flex items-center justify-center p-4 sm:p-8 z-[90] transition-opacity">
          <div className="bg-white sm:rounded-2xl shadow-2xl w-full h-full sm:h-auto sm:max-h-[85vh] sm:max-w-2xl p-4 sm:p-6 relative flex flex-col">
            <div className="flex justify-between items-center mb-6 border-b border-gray-100 pb-4">
              <h2 className="text-xl font-bold text-gray-900">Version History</h2>
              <button onClick={() => setShowHistoryModal(false)} className="p-2 text-gray-500 hover:bg-gray-100 rounded-full transition-colors"><svg xmlns="http://www.w3.org/2000/svg" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M18 6 6 18" /><path d="m6 6 12 12" /></svg></button>
            </div>
            <div className="overflow-y-auto pr-2 flex-1 custom-scrollbar space-y-4">
              {(!notes.find((n) => n.id === editingNote.id)?.edit_history || notes.find((n) => n.id === editingNote.id).edit_history.length === 0) ? (
                <p className="text-sm text-gray-500 italic text-center py-4">No previous versions available.</p>
              ) : (
                notes.find((n) => n.id === editingNote.id).edit_history.map((historyItem, idx) => (
                  <div key={idx} className="p-4 bg-gray-50 rounded-xl border border-gray-200 shadow-sm relative group">
                    <p className="text-xs font-bold text-gray-500 mb-2">{formatTime(historyItem.saved_at)}</p>
                    <h4 className="font-semibold text-gray-800 mb-1">{historyItem.title || 'Untitled'}</h4>
                    <p className="text-sm text-gray-600 line-clamp-3">{historyItem.is_checklist ? historyItem.checklist_items?.map((i) => i.text).join(', ') : historyItem.content}</p>
                    <button onClick={() => restoreVersion(historyItem)} className="absolute top-4 right-4 bg-blue-100 text-blue-700 px-3 py-1.5 rounded-lg text-xs font-bold opacity-0 group-hover:opacity-100 transition-opacity hover:bg-blue-200">Restore This</button>
                  </div>
                ))
              )}
            </div>
          </div>
        </div>
      )}

      {zoomedImage && (
        <div className="fixed inset-0 bg-black/85 z-[110] flex items-center justify-center p-4 cursor-zoom-out" onClick={() => setZoomedImage(null)}>
          <img src={zoomedImage} alt="Zoomed" className="max-w-full max-h-full object-contain rounded-xl shadow-2xl" />
        </div>
      )}
    </main>
  );
}