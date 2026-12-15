import { useState, useRef, useEffect, forwardRef, useImperativeHandle } from 'react';
import { supabase } from '../supabaseClient';
import imageCompression from 'browser-image-compression';
import NoteToolbar from './NoteToolbar';
import ChecklistEditor from './ChecklistEditor';
import { formatTime, getStats, getBgStyle, downloadNoteAsTxt, generateSmartTags } from '../utils/noteHelpers';

const EditNoteModal = forwardRef(function EditNoteModal(
  {
    editingNote,
    setEditingNote,
    notes,
    fetchNotes,
    allLabels,
    customNoteBgs,
    setCustomNoteBgs,
    appTheme,
    showToast,
    handleCopyNote,
    onOpenHistory,
    onZoomImage,
    isHistoryOpen,
    onCloseComplete,
  },
  ref
) {
  const [previewFontEdit, setPreviewFontEdit] = useState(null);
  const [noteHistory, setNoteHistory] = useState([]);
  const [historyIndex, setHistoryIndex] = useState(-1);
  const [isClosingEdit, setIsClosingEdit] = useState(false);
  const [isUploadingBg, setIsUploadingBg] = useState(false);

  const editFileInputRef = useRef(null);

  useEffect(() => {
    if (editingNote) {
      setNoteHistory([{ title: editingNote.title, content: editingNote.content }]);
      setHistoryIndex(0);
      setIsClosingEdit(false);
      setPreviewFontEdit(null);
    }
  }, [editingNote?.id]);

  const handleEditChange = (field, value) => {
    setEditingNote((prev) => {
      const newState = { ...prev };
      if (typeof field === 'object') Object.assign(newState, field);
      else newState[field] = value;
      return newState;
    });

    if (field === 'title' || field === 'content' || field === 'checklist_items' || field === 'is_checklist') {
      const newHist = noteHistory.slice(0, historyIndex + 1);
      newHist.push({
        title: field === 'title' ? value : editingNote.title,
        content: field === 'content' ? value : editingNote.content,
      });
      setNoteHistory(newHist);
      setHistoryIndex(newHist.length - 1);
    }
  };

  const undoEdit = () => {
    if (historyIndex > 0) {
      const prev = noteHistory[historyIndex - 1];
      setEditingNote({ ...editingNote, ...prev });
      setHistoryIndex(historyIndex - 1);
    }
  };

  const redoEdit = () => {
    if (historyIndex < noteHistory.length - 1) {
      const next = noteHistory[historyIndex + 1];
      setEditingNote({ ...editingNote, ...next });
      setHistoryIndex(historyIndex + 1);
    }
  };

  const handleAutoTag = () => {
    if (!editingNote) return;
    const foundTags = generateSmartTags(editingNote.title, editingNote.content, editingNote.checklist_items);
    if (foundTags.length === 0) {
      if (showToast) showToast('No matching smart keywords found in note.', 'error');
      return;
    }
    const existing = editingNote.labels || [];
    handleEditChange('labels', [...new Set([...existing, ...foundTags])]);
    if (showToast) showToast(`${foundTags.length} Smart Label(s) added!`);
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
      handleEditChange({ bg_image_url: publicUrl, color: '' });
      if (showToast) showToast('Custom theme applied!');
    } catch {
      if (showToast) showToast('Failed to upload background theme.', 'error');
    } finally {
      setIsUploadingBg(false);
    }
  };

  const handleEditImageChange = async (e) => {
    const file = e.target.files[0];
    if (!file) return;
    setIsUploadingBg(true);
    try {
      const compressedFile = await imageCompression(file, { maxSizeMB: 0.5, maxWidthOrHeight: 1080 });
      const { data: { session } } = await supabase.auth.getSession();
      const filePath = `${session.user.id}/${Date.now()}.${compressedFile.name.split('.').pop()}`;
      await supabase.storage.from('note-images').upload(filePath, compressedFile);
      const { data } = supabase.storage.from('note-images').getPublicUrl(filePath);
      handleEditChange('image_url', data.publicUrl);
      if (showToast) showToast('Image uploaded');
    } catch {
      if (showToast) showToast('Failed to upload image.', 'error');
    } finally {
      setIsUploadingBg(false);
    }
  };

  const saveAndCloseEdit = async () => {
    if (!editingNote || isHistoryOpen || isClosingEdit) return;
    setIsClosingEdit(true);

    const originalNote = notes.find((n) => n.id === editingNote.id);
    if (originalNote) {
      let updatedHistoryArray = originalNote.edit_history || [];
      const isChanged =
        originalNote.title !== editingNote.title ||
        originalNote.content !== editingNote.content ||
        JSON.stringify(originalNote.checklist_items) !== JSON.stringify(editingNote.checklist_items);

      if (isChanged) {
        updatedHistoryArray = [
          {
            title: originalNote.title,
            content: originalNote.content,
            is_checklist: originalNote.is_checklist,
            checklist_items: originalNote.checklist_items,
            saved_at: new Date().toISOString(),
          },
          ...updatedHistoryArray,
        ];
      }

      supabase
        .from('notes')
        .update({
          title: editingNote.title,
          content: editingNote.content,
          color: editingNote.color,
          bg_image_url: editingNote.bg_image_url,
          image_url: editingNote.image_url,
          font_family: editingNote.font_family,
          text_color: editingNote.text_color,
          frame_style: editingNote.frame_style,
          labels: editingNote.labels,
          is_checklist: editingNote.is_checklist,
          checklist_items: editingNote.checklist_items,
          edit_history: updatedHistoryArray,
          updated_at: new Date().toISOString(),
        })
        .eq('id', editingNote.id)
        .then(() => fetchNotes());
    }

    setTimeout(() => {
      onCloseComplete();
      setIsClosingEdit(false);
      setNoteHistory([]);
    }, 300);
  };

  const triggerClose = () => {
    if (window.innerWidth < 640 && window.history.state?.noteModal === 'edit') {
      window.history.back();
    } else {
      saveAndCloseEdit();
    }
  };

  const latestRef = useRef({ saveAndCloseEdit, triggerClose });
  useEffect(() => {
    latestRef.current = { saveAndCloseEdit, triggerClose };
  });

  useImperativeHandle(ref, () => ({
    triggerClose: () => latestRef.current.triggerClose(),
    saveDirectly: () => latestRef.current.saveAndCloseEdit(),
  }));

  useEffect(() => {
    const handlePopState = () => {
      latestRef.current.saveAndCloseEdit();
    };
    window.addEventListener('popstate', handlePopState);
    return () => window.removeEventListener('popstate', handlePopState);
  }, []);

  if (!editingNote || editingNote.is_trashed) return null;

  const activeFontEdit = previewFontEdit || editingNote.font_family || 'font-sans';
  const editTextHighlight = editingNote.bg_image_url ? 'img-text-highlight' : '';
  const editStats = getStats(editingNote.content, editingNote.is_checklist, editingNote.checklist_items);

  return (
    <div
      className={`fixed inset-0 bg-gray-900/40 flex items-center justify-center sm:p-6 md:p-8 z-[60] transition-opacity duration-300 ease-in-out ${
        isHistoryOpen || isClosingEdit ? 'opacity-0' : 'opacity-100'
      }`}
      onMouseDown={triggerClose}
    >
      <div
        className={`relative shadow-2xl w-full flex flex-col z-50 transition-all duration-300 ease-out transform ${
          isClosingEdit ? 'scale-95 translate-y-4 opacity-0' : 'scale-100 translate-y-0 opacity-100'
        } h-full sm:h-auto sm:max-h-[85vh] sm:max-w-3xl sm:rounded-2xl`}
        onMouseDown={(e) => e.stopPropagation()}
      >
        <div
          className={`absolute inset-0 z-0 bg-cover bg-center sm:rounded-2xl ${editingNote.frame_style || 'shape-rounded'}`}
          style={getBgStyle(editingNote.color, editingNote.bg_image_url)}
        >
          {editingNote.bg_image_url && <div className="absolute inset-0 bg-black/20 sm:rounded-2xl"></div>}
        </div>

        <div className="relative z-10 flex flex-col flex-1 h-full overflow-hidden">
          {isUploadingBg && (
            <div className="absolute inset-0 bg-white/50 backdrop-blur-sm z-[100] flex flex-col items-center justify-center rounded-2xl">
              <svg className="animate-spin h-8 w-8 text-blue-600 mb-2" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24">
                <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle>
                <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
              </svg>
            </div>
          )}

          {/* MOBILE FULL-SCREEN HEADER */}
          <div className="sm:hidden flex items-center justify-between px-4 py-3 shrink-0 bg-white/40 backdrop-blur-md border-b border-black/10 z-20 sticky top-0">
            <button
              type="button"
              onClick={triggerClose}
              className="flex items-center gap-1 font-bold text-gray-800 bg-white/50 px-3 py-1.5 rounded-lg shadow-sm"
            >
              <svg xmlns="http://www.w3.org/2000/svg" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5">
                <path d="m15 18-6-6 6-6"/>
              </svg>
              Back
            </button>
            {(editingNote.updated_at || editingNote.created_at) && (
              <span className="text-xs font-bold text-gray-600 bg-white/50 px-2 py-1 rounded">
                Edited {formatTime(editingNote.updated_at || editingNote.created_at)}
              </span>
            )}
          </div>

          <div className="flex-1 overflow-y-auto px-4 md:px-6 pt-4 md:pt-6 pb-2 custom-scrollbar flex flex-col">
            {editingNote.image_url && (
              <div className="relative mb-4 shrink-0">
                <img
                  src={editingNote.image_url}
                  alt="Note"
                  onClick={() => onZoomImage(editingNote.image_url)}
                  className="w-full max-h-60 object-contain rounded-xl bg-black/5 cursor-zoom-in"
                  title="Click to zoom"
                />
                <button
                  type="button"
                  onClick={() => handleEditChange('image_url', null)}
                  className="absolute top-2 right-2 bg-gray-900/80 text-white rounded-full p-1.5 hover:bg-red-600 shadow-md"
                >
                  <svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                    <path d="M18 6 6 18"/><path d="m6 6 12 12"/>
                  </svg>
                </button>
              </div>
            )}

            <input
              type="text"
              style={{ color: editingNote.text_color || '#111827' }}
              value={editingNote.title}
              onChange={(e) => handleEditChange('title', e.target.value)}
              className={`w-full shrink-0 outline-none text-2xl md:text-3xl font-bold mb-4 bg-transparent px-1 ${activeFontEdit} ${editTextHighlight}`}
              placeholder="Title"
            />

            {editingNote.is_checklist ? (
              <ChecklistEditor
                items={editingNote.checklist_items || []}
                setItems={(items) => setEditingNote({ ...editingNote, checklist_items: items })}
                fontClass={activeFontEdit}
                textColor={editingNote.text_color || '#111827'}
                highlightClass={editTextHighlight}
              />
            ) : (
              <textarea
                style={{ color: editingNote.text_color || '#111827' }}
                value={editingNote.content}
                onChange={(e) => handleEditChange('content', e.target.value)}
                className={`w-full outline-none text-lg md:text-xl resize-none flex-1 min-h-[150px] sm:min-h-[200px] bg-transparent font-medium px-1 ${activeFontEdit} ${editTextHighlight}`}
                placeholder="Note content..."
              />
            )}

            <div className="shrink-0 mt-auto pt-4 flex items-center justify-between gap-2 mb-1">
              <div className="flex flex-wrap gap-1.5">
                {editingNote.labels &&
                  editingNote.labels.map((l) => (
                    <span key={l} className="bg-gray-900 text-white text-[11px] font-bold px-2.5 py-1 rounded-full shadow-sm">
                      {l}
                    </span>
                  ))}
              </div>
              <span className="text-[11px] font-bold ml-auto shrink-0" style={{ color: editingNote.text_color || '#111827', opacity: 0.65 }}>
                {editStats.words} Words | {editStats.chars} Chars
              </span>
            </div>
          </div>

          <div className="shrink-0 px-4 pb-4 sm:px-6 sm:pb-4 sm:pt-2 border-t border-black/10 mt-2 bg-white/90 sm:bg-transparent backdrop-blur-xl sm:backdrop-blur-none z-50 sm:rounded-b-2xl">
            <NoteToolbar
              isEditing={true}
              appTheme={appTheme}
              currentFont={editingNote.font_family}
              onFontChange={(f) => handleEditChange('font_family', f)}
              onFontHover={setPreviewFontEdit}
              currentShape={editingNote.frame_style}
              onShapeChange={(s) => handleEditChange('frame_style', s)}
              currentColor={editingNote.color}
              currentTextColor={editingNote.text_color || '#111827'}
              onTextColorChange={(c) => handleEditChange('text_color', c)}
              onThemeChange={(theme) => handleEditChange(theme)}
              currentBgImage={editingNote.bg_image_url}
              onCustomBgUpload={handleCustomBgUpload}
              customNoteBgs={customNoteBgs}
              onAddImage={() => editFileInputRef.current.click()}
              onToggleLabel={(l) => {
                const lbls = editingNote.labels || [];
                handleEditChange('labels', lbls.includes(l) ? lbls.filter((x) => x !== l) : [...lbls, l]);
              }}
              allLabels={allLabels}
              currentLabels={editingNote.labels || []}
              isChecklist={editingNote.is_checklist}
              onToggleChecklist={() => {
                const isNowList = !editingNote.is_checklist;
                let newItems = editingNote.checklist_items || [];
                let newContent = editingNote.content;
                if (isNowList) {
                  newItems = editingNote.content
                    .split('\n')
                    .filter((t) => t.trim() !== '')
                    .map((text) => ({ id: crypto.randomUUID(), text, is_completed: false }));
                  newContent = '';
                } else {
                  newContent = newItems.map((item) => item.text).join('\n');
                  newItems = [];
                }
                handleEditChange({ is_checklist: isNowList, checklist_items: newItems, content: newContent });
              }}
              onHistory={onOpenHistory}
              onDownload={() => downloadNoteAsTxt(editingNote, showToast)}
              onDelete={async () => {
                await supabase.from('notes').update({ is_trashed: true }).eq('id', editingNote.id);
                onCloseComplete();
                fetchNotes();
                if (showToast) showToast('Note moved to Trash');
              }}
              onCopy={(e) => {
                handleCopyNote(e, editingNote);
                onCloseComplete();
              }}
              onArchive={async (e) => {
                e.stopPropagation();
                await supabase.from('notes').update({ is_archived: !editingNote.is_archived }).eq('id', editingNote.id);
                onCloseComplete();
                fetchNotes();
                if (showToast) showToast(editingNote.is_archived ? 'Note unarchived' : 'Note archived');
              }}
              isArchived={editingNote.is_archived}
              lastEdited={formatTime(editingNote.updated_at || editingNote.created_at)}
              onUndo={undoEdit}
              onRedo={redoEdit}
              canUndo={historyIndex > 0}
              canRedo={historyIndex < noteHistory.length - 1}
              onClose={triggerClose}
              onAutoTag={handleAutoTag}
              hasBgImage={!!editingNote.bg_image_url}
            />
            <input type="file" accept="image/*" ref={editFileInputRef} onChange={handleEditImageChange} className="hidden" />
          </div>
        </div>
      </div>
    </div>
  );
});

export default EditNoteModal;