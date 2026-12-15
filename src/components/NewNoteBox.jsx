import { useState, useRef, useEffect, forwardRef, useImperativeHandle } from 'react';
import { supabase } from '../supabaseClient';
import imageCompression from 'browser-image-compression';
import NoteToolbar from './NoteToolbar';
import ChecklistEditor from './ChecklistEditor';
import { getStats, getBgStyle, downloadNoteAsTxt, generateSmartTags } from '../utils/noteHelpers';

const NewNoteBox = forwardRef(function NewNoteBox(
  {
    isExpanded,
    onOpen,
    onCloseComplete,
    fetchNotes,
    allLabels,
    customNoteBgs,
    setCustomNoteBgs,
    appTheme,
    showToast,
    onZoomImage,
    isBlocked,
  },
  ref
) {
  const [title, setTitle] = useState('');
  const [content, setContent] = useState('');
  const [newColor, setNewColor] = useState('');
  const [newTextColor, setNewTextColor] = useState('#111827');
  const [newBgImage, setNewBgImage] = useState('');
  const [newFont, setNewFont] = useState('font-sans');
  const [previewFontNew, setPreviewFontNew] = useState(null);
  const [newShape, setNewShape] = useState('shape-rounded');
  const [newLabels, setNewLabels] = useState([]);
  const [isNewChecklist, setIsNewChecklist] = useState(false);
  const [newChecklistItems, setNewChecklistItems] = useState([]);
  const [imageFile, setImageFile] = useState(null);
  const [imagePreview, setImagePreview] = useState(null);
  const [isUploadingBg, setIsUploadingBg] = useState(false);
  const [isToolbarMenuOpen, setIsToolbarMenuOpen] = useState(false);

  const [newHistory, setNewHistory] = useState([{ title: '', content: '' }]);
  const [newHistoryIndex, setNewHistoryIndex] = useState(0);

  const fileInputRef = useRef(null);
  const newNoteRef = useRef(null);

  const handleNewChange = (field, value) => {
    if (field === 'title') setTitle(value);
    if (field === 'content') setContent(value);
    const updatedHistory = newHistory.slice(0, newHistoryIndex + 1);
    updatedHistory.push({
      title: field === 'title' ? value : title,
      content: field === 'content' ? value : content,
    });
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
      const items = content
        .split('\n')
        .filter((t) => t.trim() !== '')
        .map((text) => ({ id: crypto.randomUUID(), text, is_completed: false }));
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

  const handleAutoTag = () => {
    const foundTags = generateSmartTags(title, content, newChecklistItems);
    if (foundTags.length === 0) {
      if (showToast) showToast('No matching smart keywords found in note.', 'error');
      return;
    }
    setNewLabels([...new Set([...newLabels, ...foundTags])]);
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
      setNewBgImage(publicUrl);
      setNewColor('');
      if (showToast) showToast('Custom theme applied!');
    } catch {
      if (showToast) showToast('Failed to upload background theme.', 'error');
    } finally {
      setIsUploadingBg(false);
    }
  };

  const handleImageChange = async (e) => {
    const file = e.target.files[0];
    if (!file) return;
    onOpen();
    setIsUploadingBg(true);
    try {
      const compressedFile = await imageCompression(file, { maxSizeMB: 0.5, maxWidthOrHeight: 1080 });
      setImageFile(compressedFile);
      setImagePreview(URL.createObjectURL(compressedFile));
    } catch {
      if (showToast) showToast('Failed to compress image.', 'error');
    } finally {
      setIsUploadingBg(false);
    }
  };

  const handleAddNote = async () => {
    if (!isExpanded) return;
    if (!title.trim() && !content.trim() && newChecklistItems.length === 0 && !imageFile && !newBgImage) {
      onCloseComplete();
      return;
    }

    onCloseComplete();
    try {
      const { data: { session } } = await supabase.auth.getSession();
      let uploadedImageUrl = null;
      if (imageFile) {
        const filePath = `${session.user.id}/${Date.now()}.${imageFile.name.split('.').pop()}`;
        await supabase.storage.from('note-images').upload(filePath, imageFile);
        const { data } = supabase.storage.from('note-images').getPublicUrl(filePath);
        uploadedImageUrl = data.publicUrl;
      }

      await supabase.from('notes').insert([
        {
          title,
          content,
          user_id: session.user.id,
          image_url: uploadedImageUrl,
          color: newColor,
          bg_image_url: newBgImage,
          font_family: newFont,
          text_color: newTextColor,
          frame_style: newShape,
          labels: newLabels,
          is_trashed: false,
          is_archived: false,
          is_checklist: isNewChecklist,
          checklist_items: newChecklistItems,
          edit_history: [],
        },
      ]);

      setTitle('');
      setContent('');
      setNewColor('');
      setNewTextColor('#111827');
      setNewBgImage('');
      setNewFont('font-sans');
      setNewShape('shape-rounded');
      setNewLabels([]);
      setImageFile(null);
      setImagePreview(null);
      setIsNewChecklist(false);
      setNewChecklistItems([]);
      setNewHistory([{ title: '', content: '' }]);
      setNewHistoryIndex(0);
      fetchNotes();
      if (showToast) showToast('Note saved to cloud');
    } catch {
      if (showToast) showToast('Failed to save note.', 'error');
    }
  };

  const triggerClose = () => {
    if (window.innerWidth < 640 && window.history.state?.noteModal === 'new') {
      window.history.back();
    } else {
      handleAddNote();
    }
  };

  const latestRef = useRef({ handleAddNote, triggerClose, isExpanded });
  useEffect(() => {
    latestRef.current = { handleAddNote, triggerClose, isExpanded };
  });

  useImperativeHandle(ref, () => ({
    triggerClose: () => latestRef.current.triggerClose(),
    saveDirectly: () => latestRef.current.handleAddNote(),
  }));

  useEffect(() => {
    const handlePopState = () => {
      if (latestRef.current.isExpanded) latestRef.current.handleAddNote();
    };
    window.addEventListener('popstate', handlePopState);
    return () => window.removeEventListener('popstate', handlePopState);
  }, []);

  useEffect(() => {
    const handleClickOutside = (event) => {
      if (isBlocked || isToolbarMenuOpen) return;
      if (isExpanded && newNoteRef.current && !newNoteRef.current.contains(event.target)) {
        latestRef.current.triggerClose();
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, [isExpanded, isBlocked, isToolbarMenuOpen]);

  const activeFontNew = previewFontNew || newFont;
  const newTextHighlight = newBgImage ? 'img-text-highlight' : '';
  const newStats = getStats(content, isNewChecklist, newChecklistItems);

  return (
    <div className="p-4 md:p-8 pb-4">
      <div
        ref={newNoteRef}
        className={`mx-auto group transition-all duration-300 flex flex-col ${
          isExpanded
            ? 'fixed inset-0 z-[80] sm:relative sm:inset-auto sm:z-[60] sm:max-w-3xl bg-white sm:bg-transparent'
            : 'relative z-20 max-w-2xl px-2 sm:px-0'
        }`}
        onClick={onOpen}
      >
        <div
          className={`absolute inset-0 z-0 shadow-md transition-all bg-cover bg-center ${newShape} ${
            isExpanded ? 'rounded-none sm:rounded-2xl border-0 sm:border border-gray-300' : 'border border-gray-300 rounded-2xl'
          }`}
          style={getBgStyle(newColor, newBgImage)}
        >
          {newBgImage && (
            <div className={`absolute inset-0 bg-black/20 ${isExpanded ? 'rounded-none sm:rounded-2xl' : 'rounded-2xl'}`}></div>
          )}
        </div>

        <div className={`relative z-10 flex flex-col flex-1 h-full ${isExpanded ? '' : 'p-4 md:p-5'}`}>
          {isExpanded && (
            <div className="sm:hidden flex items-center justify-between px-4 py-3 shrink-0 bg-white/40 backdrop-blur-md border-b border-black/10 z-20 sticky top-0">
              <button
                type="button"
                onClick={(e) => { e.stopPropagation(); triggerClose(); }}
                className="flex items-center gap-1 font-bold text-gray-800 bg-white/50 px-3 py-1.5 rounded-lg shadow-sm"
              >
                <svg xmlns="http://www.w3.org/2000/svg" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5">
                  <path d="m15 18-6-6 6-6"/>
                </svg>
                Back
              </button>
              <span className="text-sm font-bold text-gray-600">New Note</span>
            </div>
          )}

          {isUploadingBg && (
            <div className="absolute inset-0 bg-white/50 backdrop-blur-sm z-[100] flex flex-col items-center justify-center rounded-2xl">
              <svg className="animate-spin h-8 w-8 text-blue-600 mb-2" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24">
                <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle>
                <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
              </svg>
            </div>
          )}

          <div className={`flex-1 flex flex-col overflow-y-auto custom-scrollbar ${isExpanded ? 'p-4 sm:p-6' : ''}`}>
            {isExpanded && (
              <input
                type="text"
                style={{ color: newTextColor }}
                placeholder="Title"
                value={title}
                onChange={(e) => handleNewChange('title', e.target.value)}
                className={`w-full shrink-0 outline-none text-2xl font-bold placeholder-gray-500 mb-3 bg-transparent px-2 ${activeFontNew} ${newTextHighlight}`}
              />
            )}
            {isNewChecklist ? (
              <ChecklistEditor
                items={newChecklistItems}
                setItems={setNewChecklistItems}
                fontClass={activeFontNew}
                textColor={newTextColor}
                highlightClass={newTextHighlight}
              />
            ) : (
              <textarea
                style={{ color: newTextColor }}
                placeholder="Write Your NXT Note... (Press 'N')"
                value={content}
                onChange={(e) => handleNewChange('content', e.target.value)}
                className={`w-full outline-none text-base md:text-lg placeholder-gray-600 resize-none bg-transparent font-medium px-2 flex-1 ${
                  isExpanded ? 'min-h-[120px]' : 'h-7'
                } ${activeFontNew} ${newTextHighlight}`}
              />
            )}

            {imagePreview && (
              <div className="relative mb-3 mt-3 shrink-0">
                <img
                  src={imagePreview}
                  alt="Preview"
                  className="w-full max-h-60 object-contain rounded-xl bg-black/5 cursor-zoom-in"
                  onClick={() => onZoomImage(imagePreview)}
                />
                <button
                  type="button"
                  onClick={() => { setImageFile(null); setImagePreview(null); }}
                  className="absolute top-2 right-2 bg-gray-900/80 text-white rounded-full p-1.5 hover:bg-red-600"
                >
                  <svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                    <path d="M18 6 6 18"/><path d="m6 6 12 12"/>
                  </svg>
                </button>
              </div>
            )}

            {isExpanded && (
              <div className="shrink-0 mt-auto pt-4 flex items-center justify-between gap-2 px-2 mb-1">
                <div className="flex flex-wrap gap-1.5">
                  {newLabels.map((l) => (
                    <span key={l} className="bg-gray-900 text-white text-[11px] font-bold px-2.5 py-1 rounded-full shadow-sm">
                      {l}
                    </span>
                  ))}
                </div>
                <span className="text-[11px] font-bold ml-auto shrink-0" style={{ color: newTextColor, opacity: 0.7 }}>
                  {newStats.words} Words | {newStats.chars} Chars
                </span>
              </div>
            )}
          </div>

          {isExpanded && (
            <div className="shrink-0 bg-white/90 sm:bg-transparent backdrop-blur-xl sm:backdrop-blur-none px-2 pb-4 pt-2 sm:px-6 sm:pb-4 sm:pt-2 sm:border-t sm:border-black/10 z-50">
              <NoteToolbar
                isEditing={true}
                appTheme={appTheme}
                currentFont={newFont}
                onFontChange={setNewFont}
                onFontHover={setPreviewFontNew}
                currentShape={newShape}
                onShapeChange={setNewShape}
                currentTextColor={newTextColor}
                onTextColorChange={setNewTextColor}
                onThemeChange={(theme) => {
                  if (theme.color !== undefined) setNewColor(theme.color);
                  if (theme.bg_image_url !== undefined) setNewBgImage(theme.bg_image_url);
                }}
                currentColor={newColor}
                currentBgImage={newBgImage}
                onCustomBgUpload={handleCustomBgUpload}
                customNoteBgs={customNoteBgs}
                onAddImage={() => fileInputRef.current.click()}
                onToggleLabel={handleToggleNewLabel}
                allLabels={allLabels}
                currentLabels={newLabels}
                isChecklist={isNewChecklist}
                onToggleChecklist={toggleNewChecklist}
                onUndo={undoNew}
                onRedo={redoNew}
                canUndo={newHistoryIndex > 0}
                canRedo={newHistoryIndex < newHistory.length - 1}
                onClose={triggerClose}
                onAutoTag={handleAutoTag}
                onDownload={() =>
                  downloadNoteAsTxt(
                    { title, content, is_checklist: isNewChecklist, checklist_items: newChecklistItems, labels: newLabels },
                    showToast
                  )
                }
                onMenuToggle={setIsToolbarMenuOpen}
                hasBgImage={!!newBgImage}
              />
            </div>
          )}
        </div>
        <input type="file" accept="image/*" ref={fileInputRef} onChange={handleImageChange} className="hidden" />
      </div>
    </div>
  );
});

export default NewNoteBox;