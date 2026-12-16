import { useState, useRef, useEffect, forwardRef, useImperativeHandle } from 'react';
import { supabase } from '../supabaseClient';
import imageCompression from 'browser-image-compression';
import NoteToolbar from './NoteToolbar';
import ChecklistEditor from './ChecklistEditor';
import { formatTime, getStats, getBgStyle, downloadNoteAsTxt, generateSmartTags } from '../utils/noteHelpers';

const DEFAULT_WIDTH = 650;
const DEFAULT_HEIGHT = 550;
const MIN_WIDTH = 380;
const MIN_HEIGHT = 340;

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

  // Window states: Resizing, Maximize/Restore, Minimize
  const [modalSize, setModalSize] = useState({ width: DEFAULT_WIDTH, height: DEFAULT_HEIGHT });
  const [isMaximized, setIsMaximized] = useState(false);
  const [isMinimized, setIsMinimized] = useState(false);
  const [isResizing, setIsResizing] = useState(false);
  const [isMobile, setIsMobile] = useState(() => (typeof window !== 'undefined' ? window.innerWidth < 640 : false));

  const editFileInputRef = useRef(null);
  const resizeDataRef = useRef(null);

  useEffect(() => {
    const handleWindowResize = () => {
      setIsMobile(window.innerWidth < 640);
    };
    window.addEventListener('resize', handleWindowResize);
    return () => window.removeEventListener('resize', handleWindowResize);
  }, []);

  useEffect(() => {
    if (editingNote) {
      setNoteHistory([{ title: editingNote.title, content: editingNote.content }]);
      setHistoryIndex(0);
      setIsClosingEdit(false);
      setPreviewFontEdit(null);
      setModalSize({ width: DEFAULT_WIDTH, height: DEFAULT_HEIGHT });
      setIsMaximized(false);
      setIsMinimized(false);
    }
  }, [editingNote?.id]);

  // 8-point drag-to-resize (edges + corners)
  const startResize = (direction, e) => {
    if (isMobile || isMaximized || isMinimized) return;
    e.preventDefault();
    e.stopPropagation();

    const maxW = Math.max(MIN_WIDTH, window.innerWidth - 32);
    const maxH = Math.max(MIN_HEIGHT, window.innerHeight - 32);

    resizeDataRef.current = {
      direction,
      startX: e.clientX,
      startY: e.clientY,
      startWidth: Math.min(modalSize.width, maxW),
      startHeight: Math.min(modalSize.height, maxH),
    };
    setIsResizing(true);
  };

  useEffect(() => {
    if (!isResizing) return;

    const handlePointerMove = (e) => {
      if (!resizeDataRef.current) return;
      const { direction, startX, startY, startWidth, startHeight } = resizeDataRef.current;
      const dx = e.clientX - startX;
      const dy = e.clientY - startY;

      const maxW = Math.max(MIN_WIDTH, window.innerWidth - 32);
      const maxH = Math.max(MIN_HEIGHT, window.innerHeight - 32);

      let newWidth = startWidth;
      let newHeight = startHeight;

      if (direction.includes('e')) {
        newWidth = startWidth + dx * 2;
      } else if (direction.includes('w')) {
        newWidth = startWidth - dx * 2;
      }

      if (direction.includes('s')) {
        newHeight = startHeight + dy * 2;
      } else if (direction.includes('n')) {
        newHeight = startHeight - dy * 2;
      }

      newWidth = Math.max(MIN_WIDTH, Math.min(maxW, newWidth));
      newHeight = Math.max(MIN_HEIGHT, Math.min(maxH, newHeight));

      setModalSize({ width: Math.round(newWidth), height: Math.round(newHeight) });
    };

    const handlePointerUp = () => {
      setIsResizing(false);
      resizeDataRef.current = null;
    };

    window.addEventListener('pointermove', handlePointerMove);
    window.addEventListener('pointerup', handlePointerUp);
    window.addEventListener('pointercancel', handlePointerUp);
    return () => {
      window.removeEventListener('pointermove', handlePointerMove);
      window.removeEventListener('pointerup', handlePointerUp);
      window.removeEventListener('pointercancel', handlePointerUp);
    };
  }, [isResizing]);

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

  const persistNoteChanges = () => {
    if (!editingNote) return;
    const originalNote = notes.find((n) => n.id === editingNote.id);
    if (!originalNote) return;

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
  };

  const saveAndCloseEdit = async () => {
    if (!editingNote || isHistoryOpen || isClosingEdit) return;
    setIsClosingEdit(true);
    persistNoteChanges();

    setTimeout(() => {
      onCloseComplete();
      setIsClosingEdit(false);
      setIsMinimized(false);
      setIsMaximized(false);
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

  const latestRef = useRef({ saveAndCloseEdit, triggerClose, persistNoteChanges });
  useEffect(() => {
    latestRef.current = { saveAndCloseEdit, triggerClose, persistNoteChanges };
  });

  useImperativeHandle(ref, () => ({
    triggerClose: () => latestRef.current.triggerClose(),
    saveDirectly: () => latestRef.current.saveAndCloseEdit(),
    flushSave: () => latestRef.current.persistNoteChanges(),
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
  const hasBgImage = !!editingNote.bg_image_url;

  // Minimized Floating Bar View
  if (isMinimized) {
    return (
      <div
        onClick={() => setIsMinimized(false)}
        className={`fixed bottom-4 left-4 right-4 sm:left-auto sm:right-6 sm:w-80 z-[70] rounded-2xl shadow-2xl border border-gray-300/80 bg-white/95 backdrop-blur-xl px-4 py-3 flex items-center justify-between gap-3 cursor-pointer transition-all duration-300 ${
          isClosingEdit ? 'opacity-0 translate-y-4 scale-95' : 'opacity-100 translate-y-0 scale-100 hover:shadow-xl'
        }`}
      >
        <div className="flex items-center gap-3 min-w-0 flex-1">
          <div
            className="w-4 h-4 rounded-full shrink-0 border border-gray-300 bg-cover bg-center"
            style={getBgStyle(editingNote.color, editingNote.bg_image_url)}
          />
          <div className="min-w-0">
            <p className="text-sm font-bold text-gray-900 truncate">
              {editingNote.title?.trim() || 'Untitled Note'}
            </p>
            <p className="text-[11px] font-medium text-gray-500">Minimized - Click to restore</p>
          </div>
        </div>

        <div className="flex items-center gap-1 shrink-0">
          <button
            type="button"
            onClick={(e) => {
              e.stopPropagation();
              setIsMinimized(false);
            }}
            className="p-2 rounded-lg text-gray-700 hover:bg-black/10 transition-colors"
            title="Restore"
            aria-label="Restore"
          >
            <svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2">
              <polyline points="15 3 21 3 21 9" />
              <polyline points="9 21 3 21 3 15" />
              <line x1="21" y1="3" x2="14" y2="10" />
              <line x1="3" y1="21" x2="10" y2="14" />
            </svg>
          </button>

          <button
            type="button"
            onClick={(e) => {
              e.stopPropagation();
              setIsMinimized(false);
              setIsMaximized(true);
            }}
            className="p-2 rounded-lg text-gray-700 hover:bg-black/10 transition-colors"
            title="Maximize"
            aria-label="Maximize"
          >
            <svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2">
              <rect x="4" y="4" width="16" height="16" rx="2" />
            </svg>
          </button>

          <button
            type="button"
            onClick={(e) => {
              e.stopPropagation();
              triggerClose();
            }}
            className="p-2 rounded-lg text-gray-700 hover:bg-red-100 hover:text-red-600 transition-colors"
            title="Save & Close"
            aria-label="Close"
          >
            <svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2">
              <path d="M18 6 6 18" />
              <path d="m6 6 12 12" />
            </svg>
          </button>
        </div>
      </div>
    );
  }

  const getModalDimensionsStyle = () => {
    if (isMobile) {
      return isMaximized
        ? { width: '100vw', height: '100dvh' }
        : { width: '95vw', height: '90dvh' };
    }
    if (isMaximized) {
      return { width: 'calc(100vw - 32px)', height: 'calc(100vh - 32px)' };
    }
    return {
      width: `min(${modalSize.width}px, calc(100vw - 32px))`,
      height: `min(${modalSize.height}px, calc(100vh - 32px))`,
    };
  };

  const windowControlBtnClass = hasBgImage
    ? 'bg-white/75 backdrop-blur-md text-gray-800 hover:bg-white shadow-sm border border-black/10'
    : 'text-gray-700 hover:bg-black/10';

  const modalRadiusClass = isMobile && isMaximized ? 'rounded-none' : 'rounded-2xl';

  return (
    <div
      className={`fixed inset-0 bg-gray-900/55 backdrop-blur-[2px] flex items-center justify-center z-[60] transition-opacity duration-300 ease-in-out ${
        isHistoryOpen || isClosingEdit ? 'opacity-0 pointer-events-none' : 'opacity-100'
      } ${isMobile && isMaximized ? 'p-0' : 'p-2 sm:p-4'}`}
      onMouseDown={triggerClose}
    >
      <div
        style={getModalDimensionsStyle()}
        className={`relative shadow-2xl flex flex-col z-50 border border-black/10 ${modalRadiusClass} ${
          isResizing ? 'transition-none select-none' : 'transition-all duration-300 ease-out'
        } ${isClosingEdit ? 'scale-95 translate-y-4 opacity-0' : 'scale-100 translate-y-0 opacity-100'}`}
        onMouseDown={(e) => e.stopPropagation()}
      >
        {/* Background Layer */}
        <div
          className={`absolute inset-0 z-0 bg-cover bg-center ${modalRadiusClass}`}
          style={getBgStyle(editingNote.color, editingNote.bg_image_url)}
        >
          {hasBgImage && <div className={`absolute inset-0 bg-black/25 ${modalRadiusClass}`}></div>}
        </div>

        {/* Desktop 8-Way Draggable Resize Handles (Edges + Corners) */}
        {!isMobile && !isMaximized && (
          <>
            <div
              onPointerDown={(e) => startResize('n', e)}
              onMouseDown={(e) => e.stopPropagation()}
              className="absolute -top-1.5 left-4 right-4 h-3 cursor-ns-resize z-[85] touch-none"
              title="Resize height"
            />
            <div
              onPointerDown={(e) => startResize('s', e)}
              onMouseDown={(e) => e.stopPropagation()}
              className="absolute -bottom-1.5 left-4 right-4 h-3 cursor-ns-resize z-[85] touch-none"
              title="Resize height"
            />
            <div
              onPointerDown={(e) => startResize('w', e)}
              onMouseDown={(e) => e.stopPropagation()}
              className="absolute top-4 bottom-4 -left-1.5 w-3 cursor-ew-resize z-[85] touch-none"
              title="Resize width"
            />
            <div
              onPointerDown={(e) => startResize('e', e)}
              onMouseDown={(e) => e.stopPropagation()}
              className="absolute top-4 bottom-4 -right-1.5 w-3 cursor-ew-resize z-[85] touch-none"
              title="Resize width"
            />

            <div
              onPointerDown={(e) => startResize('nw', e)}
              onMouseDown={(e) => e.stopPropagation()}
              className="absolute -top-1.5 -left-1.5 w-4 h-4 cursor-nwse-resize z-[90] touch-none"
              title="Resize"
            />
            <div
              onPointerDown={(e) => startResize('ne', e)}
              onMouseDown={(e) => e.stopPropagation()}
              className="absolute -top-1.5 -right-1.5 w-4 h-4 cursor-nesw-resize z-[90] touch-none"
              title="Resize"
            />
            <div
              onPointerDown={(e) => startResize('sw', e)}
              onMouseDown={(e) => e.stopPropagation()}
              className="absolute -bottom-1.5 -left-1.5 w-4 h-4 cursor-nesw-resize z-[90] touch-none"
              title="Resize"
            />
            <div
              onPointerDown={(e) => startResize('se', e)}
              onMouseDown={(e) => e.stopPropagation()}
              className="absolute -bottom-1.5 -right-1.5 w-5 h-5 cursor-nwse-resize z-[90] touch-none flex items-end justify-end p-1"
              title="Drag to resize"
            >
              <svg width="10" height="10" viewBox="0 0 10 10" className="text-gray-500/70 pointer-events-none">
                <path d="M9 1L1 9M9 5L5 9" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" />
              </svg>
            </div>
          </>
        )}

        {/* Modal Content Shell */}
        <div className="relative z-10 flex flex-col flex-1 h-full min-h-0">
          {isUploadingBg && (
            <div className={`absolute inset-0 bg-white/50 backdrop-blur-sm z-[100] flex flex-col items-center justify-center ${modalRadiusClass}`}>
              <svg className="animate-spin h-8 w-8 text-blue-600 mb-2" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24">
                <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle>
                <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
              </svg>
            </div>
          )}

          {/* Top Window Header Bar */}
          <div
            onDoubleClick={() => !isMobile && setIsMaximized((prev) => !prev)}
            className={`flex items-center justify-between px-3 sm:px-5 py-2.5 shrink-0 border-b border-black/10 z-20 ${
              hasBgImage ? 'bg-white/25 backdrop-blur-md' : 'bg-black/[0.02]'
            } ${isMobile && isMaximized ? '' : 'rounded-t-2xl'}`}
          >
            <div className="flex items-center gap-2 min-w-0">
              {isMobile ? (
                <button
                  type="button"
                  onClick={triggerClose}
                  className={`flex items-center gap-1 font-bold px-3 py-1.5 min-h-[38px] rounded-xl text-sm transition-colors ${windowControlBtnClass}`}
                >
                  <svg xmlns="http://www.w3.org/2000/svg" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5">
                    <path d="m15 18-6-6 6-6" />
                  </svg>
                  Back
                </button>
              ) : (
                <span
                  className={`text-xs font-bold tracking-wide px-2.5 py-1 rounded-full ${
                    hasBgImage ? 'bg-white/75 text-gray-800 backdrop-blur-md' : 'text-gray-500'
                  }`}
                >
                  {isMaximized ? 'Maximized' : `${modalSize.width} × ${modalSize.height}`}
                </span>
              )}

              {(editingNote.updated_at || editingNote.created_at) && (
                <span
                  className={`sm:hidden text-[11px] font-bold truncate px-2 py-1 rounded-lg ${
                    hasBgImage ? 'bg-white/75 text-gray-800' : 'text-gray-600'
                  }`}
                >
                  {formatTime(editingNote.updated_at || editingNote.created_at)}
                </span>
              )}
            </div>

            <div className="flex items-center gap-1.5 shrink-0">
              <button
                type="button"
                onClick={() => setIsMinimized(true)}
                className={`flex items-center justify-center w-10 h-10 sm:w-8 sm:h-8 rounded-xl sm:rounded-lg transition-colors ${windowControlBtnClass}`}
                title="Minimize"
                aria-label="Minimize"
              >
                <svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5">
                  <line x1="5" y1="12" x2="19" y2="12" />
                </svg>
              </button>

              <button
                type="button"
                onClick={() => setIsMaximized((prev) => !prev)}
                className={`flex items-center justify-center w-10 h-10 sm:w-8 sm:h-8 rounded-xl sm:rounded-lg transition-colors ${windowControlBtnClass}`}
                title={isMaximized ? 'Restore' : 'Maximize'}
                aria-label={isMaximized ? 'Restore' : 'Maximize'}
              >
                {isMaximized ? (
                  <svg xmlns="http://www.w3.org/2000/svg" width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2">
                    <rect x="3" y="7" width="14" height="14" rx="2" />
                    <path d="M7 7V5a2 2 0 0 1 2-2h10a2 2 0 0 1 2 2v10a2 2 0 0 1-2 2h-2" />
                  </svg>
                ) : (
                  <svg xmlns="http://www.w3.org/2000/svg" width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2">
                    <rect x="4" y="4" width="16" height="16" rx="2" />
                  </svg>
                )}
              </button>

              <button
                type="button"
                onClick={triggerClose}
                className={`flex items-center justify-center w-10 h-10 sm:w-8 sm:h-8 rounded-xl sm:rounded-lg transition-colors ${
                  hasBgImage
                    ? 'bg-white/75 backdrop-blur-md text-gray-800 hover:bg-red-500 hover:text-white shadow-sm border border-black/10'
                    : 'text-gray-700 hover:bg-red-100 hover:text-red-600'
                }`}
                title="Save & Close"
                aria-label="Close"
              >
                <svg xmlns="http://www.w3.org/2000/svg" width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4">
                  <path d="M18 6 6 18" />
                  <path d="m6 6 12 12" />
                </svg>
              </button>
            </div>
          </div>

          {/* Spacious Scrollable Title & Content Area */}
          <div className="flex-1 min-h-0 overflow-y-auto px-4 sm:px-6 pt-4 pb-3 custom-scrollbar flex flex-col">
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
                    <path d="M18 6 6 18" />
                    <path d="m6 6 12 12" />
                  </svg>
                </button>
              </div>
            )}

            <input
              type="text"
              style={{ color: editingNote.text_color || '#111827' }}
              value={editingNote.title}
              onChange={(e) => handleEditChange('title', e.target.value)}
              className={`w-full shrink-0 outline-none text-2xl sm:text-3xl font-bold mb-3 bg-transparent px-1 ${activeFontEdit} ${editTextHighlight}`}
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
                className={`w-full outline-none text-base sm:text-lg resize-none flex-1 min-h-[220px] bg-transparent font-medium leading-relaxed px-1 ${activeFontEdit} ${editTextHighlight}`}
                placeholder="Note content..."
              />
            )}

            <div className="shrink-0 mt-auto pt-3 flex flex-wrap items-center justify-between gap-2">
              <div className="flex flex-wrap gap-1.5">
                {editingNote.labels &&
                  editingNote.labels.map((l) => (
                    <span key={l} className="bg-gray-900 text-white text-[11px] font-bold px-2.5 py-1 rounded-full shadow-sm">
                      {l}
                    </span>
                  ))}
              </div>
              <span
                className={`text-[11px] font-bold ml-auto shrink-0 ${hasBgImage ? 'bg-white/75 px-2 py-0.5 rounded-md' : ''}`}
                style={{ color: hasBgImage ? '#111827' : (editingNote.text_color || '#111827'), opacity: hasBgImage ? 0.9 : 0.65 }}
              >
                {editStats.words} Words | {editStats.chars} Chars
              </span>
            </div>
          </div>

          {/* Bottom Toolbar Footer */}
          <div
            className={`shrink-0 px-3 pb-3 pt-2 sm:px-5 sm:pb-4 sm:pt-2.5 border-t border-black/10 z-50 ${
              hasBgImage ? 'bg-white/85 backdrop-blur-xl' : 'bg-white/80 sm:bg-transparent backdrop-blur-xl sm:backdrop-blur-none'
            } ${isMobile && isMaximized ? '' : 'rounded-b-2xl'}`}
          >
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
              hasBgImage={false}
            />
            <input type="file" accept="image/*" ref={editFileInputRef} onChange={handleEditImageChange} className="hidden" />
          </div>
        </div>
      </div>
    </div>
  );
});

export default EditNoteModal;