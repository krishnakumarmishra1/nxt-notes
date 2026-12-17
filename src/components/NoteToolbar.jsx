import { useState, useRef, useEffect } from 'react';

export default function NoteToolbar({
  onFontChange, onFontHover, currentFont,
  onTextSizeChange, onTextSizeHover, currentTextSize = 'md',
  onTextColorChange, currentTextColor,
  onThemeChange, currentColor, currentBgImage, onCustomBgUpload, customNoteBgs = [],
  onShapeChange, currentShape, onAddImage, onToggleLabel, allLabels = [], currentLabels = [],
  onToggleChecklist, isChecklist, onUndo, onRedo, canUndo, canRedo,
  onDelete, deleteLabel = 'Delete note', onCopy, onArchive, onDownload, onHistory, onAutoTag, lastEdited, onClose,
  isEditing = false, isArchived = false, onMenuToggle, hasBgImage = false, appTheme = '#ffffff'
}) {
  const customBgInputRef = useRef(null);
  const colorDebounceRef = useRef(null);
  const solidSaveTimeoutRef = useRef(null);
  const pendingSolidRef = useRef(null);

  const colors = ['transparent', '#f28b82', '#fbbc04', '#fff475', '#ccff90', '#a7ffeb', '#cbf0f8', '#aecbfa', '#d7aefb'];
  const gradientColors = [
    'linear-gradient(135deg, #ff9a9e 0%, #fecfef 100%)',
    'linear-gradient(135deg, #a1c4fd 0%, #c2e9fb 100%)',
    'linear-gradient(135deg, #84fab0 0%, #8fd3f4 100%)',
    'linear-gradient(135deg, #fccb90 0%, #d57eeb 100%)',
    'linear-gradient(135deg, #e0c3fc 0%, #8ec5fc 100%)',
    'linear-gradient(135deg, #f6d365 0%, #fda085 100%)',
  ];
  const textColors = ['#111827', '#ffffff', '#ef4444', '#f59e0b', '#10b981', '#3b82f6', '#8b5cf6', '#ec4899'];

  const textSizes = [
    { label: 'Extra Small', short: 'XS', value: 'xs' },
    { label: 'Small', short: 'S', value: 'sm' },
    { label: 'Normal', short: 'M', value: 'md' },
    { label: 'Large', short: 'L', value: 'lg' },
    { label: 'Extra Large', short: 'XL', value: 'xl' },
  ];

  const fonts = [
    { name: 'Default Sans', value: 'font-sans' }, { name: 'Roboto', value: 'font-roboto' }, { name: 'Open Sans', value: 'font-open-sans' }, { name: 'Montserrat', value: 'font-montserrat' }, { name: 'Poppins', value: 'font-poppins' }, { name: 'Raleway', value: 'font-raleway' }, { name: 'Nunito', value: 'font-nunito' }, { name: 'Oswald', value: 'font-oswald' }, { name: 'Anton (Bold)', value: 'font-anton' }, { name: 'Serif Elegant', value: 'font-serif-elegant' }, { name: 'Merriweather', value: 'font-merriweather' }, { name: 'Lora', value: 'font-lora' }, { name: 'Playfair', value: 'font-playfair' }, { name: 'Code / Mono', value: 'font-mono-code' }, { name: 'Fira Code', value: 'font-fira-code' }, { name: 'Inconsolata', value: 'font-inconsolata' }, { name: 'Handwriting', value: 'font-handwriting' }, { name: 'Comic', value: 'font-comic' }, { name: 'Dancing Script', value: 'font-dancing' }, { name: 'Indie Flower', value: 'font-indie' }, { name: 'Shadows Light', value: 'font-shadows' }, { name: 'Satisfy', value: 'font-satisfy' }
  ];

  const shapes = [
    { name: 'Rectangle', value: 'shape-rectangle' },
    { name: 'Rounded', value: 'shape-rounded' },
    { name: 'Circle', value: 'shape-circle' },
    { name: 'Torn Paper', value: 'shape-torn' },
    { name: 'Leaf', value: 'shape-leaf' },
    { name: 'Cut Corner', value: 'shape-tag' }
  ];

  const defaultBgImages = [
    'https://images.unsplash.com/photo-1557682250-33bd709cbe85?auto=format&fit=crop&w=300&q=80',
    'https://images.unsplash.com/photo-1518640467707-6811f4a6ab73?auto=format&fit=crop&w=300&q=80',
    'https://images.unsplash.com/photo-1505909182942-e2f09aee3e89?auto=format&fit=crop&w=300&q=80',
    'https://images.unsplash.com/photo-1513542789411-b6a5d4f314cb?auto=format&fit=crop&w=300&q=80',
  ];

  const gradientAngles = [
    { label: '↘', angle: 135, title: 'Diagonal' },
    { label: '→', angle: 90, title: 'Horizontal' },
    { label: '↓', angle: 180, title: 'Vertical' },
    { label: '↗', angle: 45, title: 'Reverse Diagonal' },
  ];

  const [openMenu, setOpenMenu] = useState(null);
  const [newLabelText, setNewLabelText] = useState('');

  const [customSolidColors, setCustomSolidColors] = useState(() => {
    try {
      return JSON.parse(localStorage.getItem('nxt-custom-note-solid-colors')) || [];
    } catch {
      return [];
    }
  });

  const [showGradientMaker, setShowGradientMaker] = useState(false);
  const [gradColor1, setGradColor1] = useState('#ff9a9e');
  const [gradColor2, setGradColor2] = useState('#8ec5fc');
  const [gradAngle, setGradAngle] = useState(135);
  const [customGradients, setCustomGradients] = useState(() => {
    try {
      return JSON.parse(localStorage.getItem('nxt-custom-note-gradients')) || [];
    } catch {
      return [];
    }
  });

  const toolbarRef = useRef(null);

  useEffect(() => {
    const syncPalettes = () => {
      try {
        setCustomSolidColors(JSON.parse(localStorage.getItem('nxt-custom-note-solid-colors')) || []);
        setCustomGradients(JSON.parse(localStorage.getItem('nxt-custom-note-gradients')) || []);
      } catch {
        // ignore parse errors
      }
    };
    window.addEventListener('nxt-custom-palettes-updated', syncPalettes);
    return () => window.removeEventListener('nxt-custom-palettes-updated', syncPalettes);
  }, []);

  useEffect(() => {
    const handleClickOutside = (event) => {
      if (openMenu && toolbarRef.current && !toolbarRef.current.contains(event.target)) {
        setOpenMenu(null);
        setShowGradientMaker(false);
        if (onMenuToggle) onMenuToggle(false);
        if (onFontHover) onFontHover(null);
        if (onTextSizeHover) onTextSizeHover(null);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, [openMenu, onMenuToggle, onFontHover, onTextSizeHover]);

  useEffect(() => {
    return () => {
      if (colorDebounceRef.current) clearTimeout(colorDebounceRef.current);
      if (solidSaveTimeoutRef.current) clearTimeout(solidSaveTimeoutRef.current);
    };
  }, []);

  const handleMenuClick = (e, menuName) => {
    e.stopPropagation();
    const newMenuState = openMenu === menuName ? null : menuName;
    setOpenMenu(newMenuState);
    if (newMenuState !== 'color') setShowGradientMaker(false);
    if (onMenuToggle) onMenuToggle(!!newMenuState);
  };

  const closeMenu = () => {
    setOpenMenu(null);
    setShowGradientMaker(false);
    if (onMenuToggle) onMenuToggle(false);
    if (onFontHover) onFontHover(null);
    if (onTextSizeHover) onTextSizeHover(null);
  };

  const handleCreateLabel = (e) => {
    e.stopPropagation();
    if (newLabelText.trim()) {
      onToggleLabel(newLabelText.trim());
      setNewLabelText('');
    }
  };

  const commitPendingSolidColor = (hex) => {
    if (!hex) return;
    const normalized = hex.toLowerCase();
    let currentList = [];
    try {
      currentList = JSON.parse(localStorage.getItem('nxt-custom-note-solid-colors')) || [];
    } catch {
      currentList = [];
    }
    if (!colors.includes(normalized) && !currentList.includes(normalized)) {
      const updated = [normalized, ...currentList].slice(0, 12);
      setCustomSolidColors(updated);
      localStorage.setItem('nxt-custom-note-solid-colors', JSON.stringify(updated));
      window.dispatchEvent(new Event('nxt-custom-palettes-updated'));
    }
    pendingSolidRef.current = null;
  };

  const handleCustomBgColorPick = (hexColor) => {
    pendingSolidRef.current = hexColor;
    if (isEditing) {
      onThemeChange({ color: hexColor, bg_image_url: '' });
    } else {
      if (colorDebounceRef.current) clearTimeout(colorDebounceRef.current);
      colorDebounceRef.current = setTimeout(() => {
        onThemeChange({ color: hexColor, bg_image_url: '' });
      }, 250);
    }

    if (solidSaveTimeoutRef.current) clearTimeout(solidSaveTimeoutRef.current);
    solidSaveTimeoutRef.current = setTimeout(() => {
      commitPendingSolidColor(hexColor);
    }, 900);
  };

  const handleClearCustomSolidColors = (e) => {
    e.stopPropagation();
    setCustomSolidColors([]);
    localStorage.removeItem('nxt-custom-note-solid-colors');
    window.dispatchEvent(new Event('nxt-custom-palettes-updated'));
  };

  const handleCustomTextColorPick = (hexColor) => {
    if (!onTextColorChange) return;
    if (isEditing) {
      onTextColorChange(hexColor);
    } else {
      if (colorDebounceRef.current) clearTimeout(colorDebounceRef.current);
      colorDebounceRef.current = setTimeout(() => {
        onTextColorChange(hexColor);
      }, 250);
    }
  };

  const builtCustomGradient = `linear-gradient(${gradAngle}deg, ${gradColor1} 0%, ${gradColor2} 100%)`;

  const handleApplyCustomGradient = (e) => {
    e.stopPropagation();
    let currentList = [];
    try {
      currentList = JSON.parse(localStorage.getItem('nxt-custom-note-gradients')) || [];
    } catch {
      currentList = [];
    }
    if (!gradientColors.includes(builtCustomGradient) && !currentList.includes(builtCustomGradient)) {
      const updated = [builtCustomGradient, ...currentList].slice(0, 12);
      setCustomGradients(updated);
      localStorage.setItem('nxt-custom-note-gradients', JSON.stringify(updated));
      window.dispatchEvent(new Event('nxt-custom-palettes-updated'));
    }
    onThemeChange({ color: builtCustomGradient, bg_image_url: '' });
    closeMenu();
  };

  const handleClearCustomGradients = (e) => {
    e.stopPropagation();
    setCustomGradients([]);
    localStorage.removeItem('nxt-custom-note-gradients');
    window.dispatchEvent(new Event('nxt-custom-palettes-updated'));
  };

  const isCustomBgColor = Boolean(
    currentColor &&
    !currentColor.includes('gradient') &&
    !colors.includes(currentColor) &&
    !customSolidColors.includes(currentColor.toLowerCase())
  );

  const isCustomGradient = Boolean(
    currentColor &&
    currentColor.includes('gradient') &&
    !gradientColors.includes(currentColor) &&
    !customGradients.includes(currentColor)
  );

  const isCustomTextColor = Boolean(
    currentTextColor &&
    !textColors.includes(currentTextColor)
  );

  const getMenuThemeStyle = () => {
    if (!appTheme) return { backgroundColor: '#ffffff' };
    if (appTheme.startsWith('#')) return { backgroundColor: appTheme };
    if (appTheme.startsWith('linear')) return { backgroundImage: appTheme };
    return { backgroundColor: '#ffffff' };
  };

  const iconBtnClass = 'text-gray-800 hover:text-blue-600 transition-colors p-1.5 rounded-full hover:bg-black/5';
  const iconSize = isEditing ? 16 : 17;

  // FIX: z-30 (and z-[70] + opacity-100 when openMenu is active) keeps menus strictly above Pin button (z-20)
  const toolbarContainerClass = isEditing
    ? 'flex flex-wrap items-center justify-between gap-y-1.5 w-full relative z-[70] transition-opacity duration-200'
    : `flex items-center justify-between w-full mt-3 relative transition-all duration-300 ${
        openMenu ? 'z-[70] opacity-100' : 'z-30 opacity-0 group-hover:opacity-100'
      } ${hasBgImage ? 'bg-white/85 backdrop-blur-md px-2.5 py-1 rounded-xl shadow-md border border-white/60' : 'pt-1.5'}`;

  return (
    <div ref={toolbarRef} className={toolbarContainerClass}>
      <div className="flex items-center gap-0.5 flex-wrap">
        {isEditing && (
          <div className="relative">
            <button type="button" onClick={(e) => handleMenuClick(e, 'font')} className={iconBtnClass} title="Font Style">
              <svg xmlns="http://www.w3.org/2000/svg" width={iconSize} height={iconSize} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><polyline points="4 7 4 4 20 4 20 7" /><line x1="9" y1="20" x2="15" y2="20" /><line x1="12" y1="4" x2="12" y2="20" /></svg>
            </button>
            {openMenu === 'font' && (
              <div className="absolute bottom-full left-0 mb-3 shadow-2xl rounded-3xl z-[90] w-72 sm:w-80 max-w-[calc(100vw-2rem)] max-h-64 overflow-y-auto custom-scrollbar border border-white/40 bg-white/20 backdrop-blur-xl" onClick={(e) => e.stopPropagation()}>
                <div className="relative z-10 p-2 grid grid-cols-2 gap-1.5">
                  {fonts.map((font) => (
                    <button
                      key={font.value}
                      type="button"
                      onMouseEnter={() => onFontHover && onFontHover(font.value)}
                      onMouseLeave={() => onFontHover && onFontHover(null)}
                      onClick={(e) => {
                        e.stopPropagation();
                        onFontChange(font.value);
                        if (onFontHover) onFontHover(null);
                        closeMenu();
                      }}
                      className={`w-full text-left px-3 py-2 rounded-xl transition-all font-bold ${font.value} ${currentFont === font.value ? 'bg-blue-600 text-white shadow-md scale-105' : 'text-gray-900 bg-white/40 hover:bg-white/80 border border-white/50'}`}
                    >
                      {font.name}
                    </button>
                  ))}
                </div>
              </div>
            )}
          </div>
        )}

        {isEditing && onTextSizeChange && (
          <div className="relative">
            <button type="button" onClick={(e) => handleMenuClick(e, 'textSize')} className={iconBtnClass} title="Text Size">
              <svg xmlns="http://www.w3.org/2000/svg" width={iconSize} height={iconSize} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.1" strokeLinecap="round" strokeLinejoin="round">
                <path d="M3 7V5h11v2" />
                <path d="M8.5 5v14" />
                <path d="M6 19h5" />
                <path d="M14 12h7" />
                <path d="M17.5 12v7" />
                <path d="M16 19h3" />
              </svg>
            </button>
            {openMenu === 'textSize' && (
              <div className="absolute bottom-full left-0 mb-3 shadow-2xl rounded-3xl z-[90] w-44 max-w-[calc(100vw-2rem)] border border-white/40 overflow-hidden" style={getMenuThemeStyle()} onClick={(e) => e.stopPropagation()}>
                <div className="absolute inset-0 bg-white/85 backdrop-blur-2xl z-0"></div>
                <div className="relative z-10 py-2">
                  <p className="text-[10px] font-extrabold text-gray-600 uppercase tracking-wider px-4 py-1">Text Size</p>
                  {textSizes.map((sz) => (
                    <button
                      key={sz.value}
                      type="button"
                      onMouseEnter={() => onTextSizeHover && onTextSizeHover(sz.value)}
                      onMouseLeave={() => onTextSizeHover && onTextSizeHover(null)}
                      onClick={(e) => {
                        e.stopPropagation();
                        onTextSizeChange(sz.value);
                        if (onTextSizeHover) onTextSizeHover(null);
                        closeMenu();
                      }}
                      className={`w-full text-left px-4 py-2 text-sm font-bold flex items-center justify-between hover:bg-white/60 transition-colors ${currentTextSize === sz.value ? 'text-blue-600 bg-blue-50/60' : 'text-gray-800'}`}
                    >
                      <span>{sz.label}</span>
                      <span className="text-[10px] opacity-60">{sz.short}</span>
                    </button>
                  ))}
                </div>
              </div>
            )}
          </div>
        )}

        {isEditing && (
          <div className="relative">
            <button type="button" onClick={(e) => handleMenuClick(e, 'textColor')} className={iconBtnClass} title="Text Color">
              <svg xmlns="http://www.w3.org/2000/svg" width={iconSize} height={iconSize} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M4 20h16" /><path d="m6 16 6-12 6 12" /><path d="M8 12h8" /></svg>
            </button>
            {openMenu === 'textColor' && (
              <div className="absolute bottom-full left-0 mb-3 shadow-2xl rounded-3xl z-[90] w-52 max-w-[calc(100vw-2rem)] border border-white/40 overflow-hidden" style={getMenuThemeStyle()} onClick={(e) => e.stopPropagation()}>
                <div className="absolute inset-0 bg-white/80 backdrop-blur-2xl z-0"></div>
                <div className="relative z-10 p-4 flex flex-wrap gap-2">
                  <p className="text-[10px] font-extrabold text-gray-700 uppercase tracking-wider w-full mb-1">Text Color</p>
                  {textColors.map((color) => (
                    <button
                      key={color}
                      type="button"
                      onClick={() => {
                        onTextColorChange(color);
                        closeMenu();
                      }}
                      className={`w-8 h-8 rounded-full border hover:scale-110 transition-transform flex items-center justify-center ${currentTextColor === color ? 'border-blue-600 border-2 shadow-md' : 'border-gray-300'}`}
                      style={{ backgroundColor: color }}
                    />
                  ))}
                  <div
                    className={`relative w-8 h-8 rounded-full overflow-hidden border shadow-sm flex items-center justify-center hover:scale-110 transition-transform ${
                      isCustomTextColor ? 'border-blue-600 border-2 shadow-md' : 'border-gray-300'
                    }`}
                    style={{
                      background: isCustomTextColor
                        ? currentTextColor
                        : 'conic-gradient(from 0deg, #ef4444, #f59e0b, #10b981, #3b82f6, #8b5cf6, #ec4899, #ef4444)',
                    }}
                    title="Pick Custom Text Color"
                  >
                    <span className="w-5 h-5 rounded-full bg-white/85 text-gray-900 font-extrabold text-sm flex items-center justify-center leading-none pointer-events-none shadow-sm">
                      +
                    </span>
                    <input
                      type="color"
                      value={isCustomTextColor ? currentTextColor : '#111827'}
                      onChange={(e) => handleCustomTextColorPick(e.target.value)}
                      onClick={(e) => e.stopPropagation()}
                      className="absolute inset-0 w-full h-full cursor-pointer opacity-0"
                      aria-label="Pick custom text color"
                    />
                  </div>
                </div>
              </div>
            )}
          </div>
        )}

        <div className="relative">
          <button type="button" onClick={(e) => handleMenuClick(e, 'color')} className={iconBtnClass} title="Background Options">
            <svg xmlns="http://www.w3.org/2000/svg" width={iconSize} height={iconSize} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M12 2C6.5 2 2 6.5 2 12s4.5 10 10 10c.926 0 1.648-.746 1.648-1.688 0-.437-.18-.835-.437-1.125-.29-.289-.438-.652-.438-1.125a1.64 1.64 0 0 1 1.668-1.668h1.996c3.051 0 5.555-2.503 5.555-5.554C21.965 6.012 17.461 2 12 2z" /><circle cx="8.5" cy="7.5" r="1.5" fill="currentColor" /><circle cx="13.5" cy="6.5" r="1.5" fill="currentColor" /><circle cx="17.5" cy="10.5" r="1.5" fill="currentColor" /></svg>
          </button>
          {openMenu === 'color' && (
            <div
              className={`absolute bottom-full ${isEditing ? '-left-8 sm:left-0' : 'left-0'} mb-3 shadow-2xl rounded-3xl z-[90] w-64 sm:w-72 max-w-[calc(100vw-2rem)] max-h-80 overflow-y-auto custom-scrollbar border border-white/40`}
              style={getMenuThemeStyle()}
              onClick={(e) => e.stopPropagation()}
            >
              <div className="absolute inset-0 bg-white/85 backdrop-blur-2xl z-0"></div>
              <div className="relative z-10 p-4 flex flex-col gap-3">
                <div>
                  <div className="flex items-center justify-between mb-2">
                    <p className="text-[10px] font-extrabold text-gray-700 uppercase tracking-wider">Solid Colors</p>
                    {customSolidColors.length > 0 && (
                      <button
                        type="button"
                        onClick={handleClearCustomSolidColors}
                        className="text-[10px] font-bold text-red-500 hover:text-red-700 transition-colors"
                      >
                        Clear Custom
                      </button>
                    )}
                  </div>
                  <div className="flex flex-wrap gap-2">
                    {colors.map((color) => (
                      <button
                        key={color}
                        type="button"
                        onClick={() => {
                          onThemeChange({ color: color === 'transparent' ? '' : color, bg_image_url: '' });
                          closeMenu();
                        }}
                        className={`w-8 h-8 rounded-full border hover:scale-110 transition-transform flex items-center justify-center ${(currentColor === color || (color === 'transparent' && !currentColor && !currentBgImage)) ? 'border-blue-600 border-2 shadow-md' : 'border-gray-300'}`}
                        style={{ backgroundColor: color === 'transparent' ? '#fff' : color }}
                      >
                        {color === 'transparent' && (
                          <svg width="14" height="14" viewBox="0 0 24 24" stroke="gray" strokeWidth="2"><line x1="2" y1="2" x2="22" y2="22" /></svg>
                        )}
                      </button>
                    ))}

                    {customSolidColors.map((color) => (
                      <button
                        key={color}
                        type="button"
                        onClick={() => {
                          onThemeChange({ color, bg_image_url: '' });
                          closeMenu();
                        }}
                        className={`w-8 h-8 rounded-full border hover:scale-110 transition-transform ${currentColor?.toLowerCase() === color ? 'border-blue-600 border-2 shadow-md' : 'border-gray-300'}`}
                        style={{ backgroundColor: color }}
                        title={`Custom (${color})`}
                      />
                    ))}

                    <div
                      className={`relative w-8 h-8 rounded-full overflow-hidden border shadow-sm flex items-center justify-center hover:scale-110 transition-transform ${
                        isCustomBgColor ? 'border-blue-600 border-2 shadow-md' : 'border-gray-300'
                      }`}
                      style={{
                        background: isCustomBgColor
                          ? currentColor
                          : 'conic-gradient(from 0deg, #ef4444, #f59e0b, #10b981, #3b82f6, #8b5cf6, #ec4899, #ef4444)',
                      }}
                      title="Pick & Add Custom Solid Color"
                    >
                      <span className="w-5 h-5 rounded-full bg-white/85 text-gray-900 font-extrabold text-sm flex items-center justify-center leading-none pointer-events-none shadow-sm">
                        +
                      </span>
                      <input
                        type="color"
                        value={isCustomBgColor ? currentColor : '#3b82f6'}
                        onChange={(e) => handleCustomBgColorPick(e.target.value)}
                        onBlur={() => {
                          if (solidSaveTimeoutRef.current) clearTimeout(solidSaveTimeoutRef.current);
                          if (pendingSolidRef.current) commitPendingSolidColor(pendingSolidRef.current);
                        }}
                        onClick={(e) => e.stopPropagation()}
                        className="absolute inset-0 w-full h-full cursor-pointer opacity-0"
                        aria-label="Pick custom note color"
                      />
                    </div>
                  </div>
                </div>

                <div className="h-px bg-gray-300/50"></div>

                <div>
                  <div className="flex items-center justify-between mb-2">
                    <p className="text-[10px] font-extrabold text-gray-700 uppercase tracking-wider">Gradients</p>
                    {customGradients.length > 0 && (
                      <button
                        type="button"
                        onClick={handleClearCustomGradients}
                        className="text-[10px] font-bold text-red-500 hover:text-red-700 transition-colors"
                      >
                        Clear Custom
                      </button>
                    )}
                  </div>

                  <div className="flex flex-wrap gap-2 items-center">
                    {gradientColors.map((grad) => (
                      <button
                        key={grad}
                        type="button"
                        onClick={() => {
                          onThemeChange({ color: grad, bg_image_url: '' });
                          closeMenu();
                        }}
                        className={`w-8 h-8 rounded-full border hover:scale-110 transition-transform ${currentColor === grad ? 'border-blue-600 border-2 shadow-md' : 'border-white'}`}
                        style={{ background: grad }}
                        title="Gradient"
                      />
                    ))}

                    {customGradients.map((grad) => (
                      <button
                        key={grad}
                        type="button"
                        onClick={() => {
                          onThemeChange({ color: grad, bg_image_url: '' });
                          closeMenu();
                        }}
                        className={`w-8 h-8 rounded-full border hover:scale-110 transition-transform ${currentColor === grad ? 'border-blue-600 border-2 shadow-md' : 'border-white'}`}
                        style={{ background: grad }}
                        title="My Custom Gradient"
                      />
                    ))}

                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        setShowGradientMaker((prev) => !prev);
                      }}
                      className={`w-8 h-8 rounded-full border flex items-center justify-center hover:scale-110 transition-transform shadow-sm ${
                        showGradientMaker || isCustomGradient ? 'border-blue-600 border-2 shadow-md' : 'border-gray-300'
                      }`}
                      style={{ background: builtCustomGradient }}
                      title="Create Custom Gradient"
                      aria-label="Create custom gradient"
                    >
                      <span className="w-5 h-5 rounded-full bg-white/85 text-gray-900 font-extrabold text-sm flex items-center justify-center leading-none shadow-sm">
                        {showGradientMaker ? '−' : '+'}
                      </span>
                    </button>
                  </div>

                  {showGradientMaker && (
                    <div
                      className="mt-3 p-3 rounded-2xl bg-white/90 border border-gray-200/80 shadow-inner flex flex-col gap-2.5"
                      onClick={(e) => e.stopPropagation()}
                    >
                      <div
                        className="w-full h-8 rounded-xl border border-black/10 shadow-sm"
                        style={{ background: builtCustomGradient }}
                      />

                      <div className="flex items-center justify-between gap-2">
                        <label className="flex items-center gap-2 cursor-pointer flex-1 bg-gray-50 hover:bg-gray-100 px-2.5 py-1.5 rounded-xl border border-gray-200">
                          <span className="relative w-6 h-6 rounded-full border border-gray-300 shrink-0 overflow-hidden" style={{ backgroundColor: gradColor1 }}>
                            <input
                              type="color"
                              value={gradColor1}
                              onChange={(e) => setGradColor1(e.target.value)}
                              onClick={(e) => e.stopPropagation()}
                              className="absolute inset-0 w-full h-full opacity-0 cursor-pointer"
                            />
                          </span>
                          <span className="text-[11px] font-bold text-gray-700">Color 1</span>
                        </label>

                        <label className="flex items-center gap-2 cursor-pointer flex-1 bg-gray-50 hover:bg-gray-100 px-2.5 py-1.5 rounded-xl border border-gray-200">
                          <span className="relative w-6 h-6 rounded-full border border-gray-300 shrink-0 overflow-hidden" style={{ backgroundColor: gradColor2 }}>
                            <input
                              type="color"
                              value={gradColor2}
                              onChange={(e) => setGradColor2(e.target.value)}
                              onClick={(e) => e.stopPropagation()}
                              className="absolute inset-0 w-full h-full opacity-0 cursor-pointer"
                            />
                          </span>
                          <span className="text-[11px] font-bold text-gray-700">Color 2</span>
                        </label>
                      </div>

                      <div className="flex items-center justify-between gap-1.5">
                        <div className="flex items-center gap-1">
                          {gradientAngles.map((item) => (
                            <button
                              key={item.angle}
                              type="button"
                              onClick={(e) => {
                                e.stopPropagation();
                                setGradAngle(item.angle);
                              }}
                              className={`w-7 h-7 rounded-lg text-xs font-extrabold transition-colors ${
                                gradAngle === item.angle
                                  ? 'bg-gray-900 text-white shadow-sm'
                                  : 'bg-gray-100 text-gray-700 hover:bg-gray-200'
                              }`}
                              title={item.title}
                            >
                              {item.label}
                            </button>
                          ))}
                        </div>

                        <button
                          type="button"
                          onClick={handleApplyCustomGradient}
                          className="px-3 py-1.5 rounded-xl bg-blue-600 hover:bg-blue-700 text-white text-xs font-extrabold shadow-sm transition-colors"
                        >
                          Apply
                        </button>
                      </div>
                    </div>
                  )}
                </div>

                <div className="h-px bg-gray-300/50"></div>

                <div>
                  <p className="text-[10px] font-extrabold text-gray-700 uppercase tracking-wider mb-2">Themes Gallery</p>
                  <div className="flex flex-wrap gap-2 items-center">
                    <button
                      type="button"
                      onClick={() => {
                        onThemeChange({ bg_image_url: '' });
                        closeMenu();
                      }}
                      className="w-8 h-8 rounded-full border border-gray-300 flex items-center justify-center hover:bg-gray-100 transition-colors bg-white"
                      title="No Background"
                    >
                      <svg width="14" height="14" viewBox="0 0 24 24" stroke="gray" strokeWidth="2"><line x1="2" y1="2" x2="22" y2="22" /></svg>
                    </button>
                    {defaultBgImages.map((bg) => (
                      <button
                        key={bg}
                        type="button"
                        onClick={() => {
                          onThemeChange({ color: '', bg_image_url: bg });
                          closeMenu();
                        }}
                        className={`w-8 h-8 rounded-full border hover:scale-110 transition-transform bg-cover bg-center ${currentBgImage === bg ? 'border-blue-600 border-2 shadow-md' : 'border-gray-300'}`}
                        style={{ backgroundImage: `url(${bg})` }}
                        title="Theme"
                      />
                    ))}
                    {customNoteBgs.map((bg) => (
                      <button
                        key={bg}
                        type="button"
                        onClick={() => {
                          onThemeChange({ color: '', bg_image_url: bg });
                          closeMenu();
                        }}
                        className={`w-8 h-8 rounded-full border hover:scale-110 transition-transform bg-cover bg-center ${currentBgImage === bg ? 'border-blue-600 border-2 shadow-md' : 'border-gray-300'}`}
                        style={{ backgroundImage: `url(${bg})` }}
                        title="My Theme"
                      />
                    ))}
                    {onCustomBgUpload && (
                      <>
                        <button
                          type="button"
                          onClick={() => customBgInputRef.current?.click()}
                          className="w-8 h-8 rounded-full border border-dashed border-gray-400 flex items-center justify-center hover:bg-gray-100 transition-colors bg-white text-gray-600 font-bold"
                          title="Upload custom background"
                        >
                          +
                        </button>
                        <input
                          ref={customBgInputRef}
                          type="file"
                          accept="image/*"
                          className="hidden"
                          onChange={(e) => {
                            const file = e.target.files?.[0];
                            if (file) {
                              onCustomBgUpload(file);
                              closeMenu();
                            }
                            e.target.value = '';
                          }}
                        />
                      </>
                    )}
                  </div>
                </div>
              </div>
            </div>
          )}
        </div>

        {isEditing && (
          <div className="relative">
            <button type="button" onClick={(e) => handleMenuClick(e, 'shape')} className={iconBtnClass} title="Note Shape">
              <svg xmlns="http://www.w3.org/2000/svg" width={iconSize} height={iconSize} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><rect width="12" height="12" x="2" y="10" rx="2" ry="2" /><path d="m21.92 7.62-4.54-4.54a2 2 0 0 0-2.83 0L10 7.62v4.38h4.38l4.54-4.54a2 2 0 0 0 0-2.84z" /></svg>
            </button>
            {openMenu === 'shape' && (
              <div className="absolute bottom-full left-0 mb-3 shadow-2xl rounded-3xl z-[90] w-40 border border-white/40 overflow-hidden" style={getMenuThemeStyle()} onClick={(e) => e.stopPropagation()}>
                <div className="absolute inset-0 bg-white/85 backdrop-blur-2xl z-0"></div>
                <div className="relative z-10 py-2">
                  {shapes.map((shape) => (
                    <button
                      key={shape.value}
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        onShapeChange(shape.value);
                        closeMenu();
                      }}
                      className={`w-full text-left px-5 py-2.5 text-sm font-bold hover:bg-white/60 transition-colors ${currentShape === shape.value ? 'text-blue-600' : 'text-gray-800'}`}
                    >
                      {shape.name}
                    </button>
                  ))}
                </div>
              </div>
            )}
          </div>
        )}

        <button type="button" onClick={(e) => { e.stopPropagation(); onAddImage(); }} className={iconBtnClass} title="Add Image">
          <svg xmlns="http://www.w3.org/2000/svg" width={iconSize} height={iconSize} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><rect width="18" height="18" x="3" y="3" rx="2" ry="2" /><circle cx="9" cy="9" r="2" /><path d="m21 15-3.086-3.086a2 2 0 0 0-2.828 0L6 21" /></svg>
        </button>

        {isEditing && (
          <button type="button" onClick={(e) => { e.stopPropagation(); onToggleChecklist(); }} className={`transition-colors p-1.5 rounded-full hover:bg-black/5 ${isChecklist ? 'text-blue-600 bg-blue-100' : 'text-gray-800 hover:text-blue-600'}`} title={isChecklist ? 'Hide checkboxes' : 'Show checkboxes'}>
            <svg xmlns="http://www.w3.org/2000/svg" width={iconSize} height={iconSize} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><polyline points="9 11 12 14 22 4" /><path d="M21 12v7a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h11" /></svg>
          </button>
        )}

        <div className="relative">
          <button type="button" onClick={(e) => handleMenuClick(e, 'label')} className={iconBtnClass} title="Change Labels">
            <svg xmlns="http://www.w3.org/2000/svg" width={iconSize} height={iconSize} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M12.586 2.586A2 2 0 0 0 11.172 2H4a2 2 0 0 0-2 2v7.172a2 2 0 0 0 .586 1.414l8.704 8.704a2.426 2.426 0 0 0 3.42 0l6.58-6.58a2.426 2.426 0 0 0 0-3.42z" /><circle cx="7.5" cy="7.5" r="1.5" fill="currentColor" /></svg>
          </button>
          {openMenu === 'label' && (
            <div className="absolute bottom-full right-0 sm:left-0 sm:right-auto mb-3 shadow-2xl rounded-3xl z-[90] w-56 sm:w-60 max-w-[calc(100vw-2rem)] border border-white/40 overflow-hidden" style={getMenuThemeStyle()} onClick={(e) => e.stopPropagation()}>
              <div className="absolute inset-0 bg-white/85 backdrop-blur-2xl z-0"></div>
              <div className="relative z-10 p-4">
                <input
                  type="text"
                  autoFocus
                  placeholder="Enter label name"
                  value={newLabelText}
                  onChange={(e) => setNewLabelText(e.target.value)}
                  className="w-full text-sm font-bold px-3 py-2 outline-none border border-gray-200 rounded-xl mb-3 text-gray-900 bg-white/50"
                />
                <div className="max-h-40 overflow-y-auto space-y-1 custom-scrollbar pr-1">
                  {allLabels.map((label) => (
                    <label key={label} className="flex items-center gap-3 w-full cursor-pointer hover:bg-white/60 p-2 rounded-xl">
                      <input
                        type="checkbox"
                        checked={currentLabels.includes(label)}
                        onChange={(e) => {
                          e.stopPropagation();
                          onToggleLabel(label);
                        }}
                        className="w-4 h-4 text-blue-600 rounded"
                      />
                      <span className="text-sm font-bold text-gray-800">{label}</span>
                    </label>
                  ))}
                </div>
                {newLabelText.trim() !== '' && !allLabels.includes(newLabelText.trim()) && (
                  <button type="button" onClick={handleCreateLabel} className="mt-3 w-full text-left text-sm font-extrabold text-[var(--color-primary)] px-3 py-2 bg-blue-50/50 hover:bg-blue-100/50 rounded-xl transition-colors">
                    + Create "{newLabelText.trim()}"
                  </button>
                )}
              </div>
            </div>
          )}
        </div>

        {onArchive && (
          <button type="button" onClick={(e) => { e.stopPropagation(); onArchive(e); }} className={iconBtnClass} title={isArchived ? 'Unarchive' : 'Archive'}>
            <svg xmlns="http://www.w3.org/2000/svg" width={iconSize} height={iconSize} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><polyline points="21 8 21 21 3 21 3 8" /><rect width="22" height="5" x="1" y="3" rx="1" /><line x1="10" y1="12" x2="14" y2="12" /></svg>
          </button>
        )}

        <div className="relative">
          <button type="button" onClick={(e) => handleMenuClick(e, 'more')} className={iconBtnClass} title="More">
            <svg xmlns="http://www.w3.org/2000/svg" width={iconSize} height={iconSize} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><circle cx="12" cy="12" r="1" /><circle cx="12" cy="5" r="1" /><circle cx="12" cy="19" r="1" /></svg>
          </button>
          {openMenu === 'more' && (
            <div className="absolute bottom-full right-0 md:left-0 md:right-auto mb-3 shadow-2xl rounded-3xl z-[90] w-48 border border-white/40 overflow-hidden" style={getMenuThemeStyle()} onClick={(e) => e.stopPropagation()}>
              <div className="absolute inset-0 bg-white/85 backdrop-blur-2xl z-0"></div>
              <div className="relative z-10 py-2">
                {onDelete && <button type="button" onClick={(e) => { e.stopPropagation(); onDelete(e); closeMenu(); }} className="w-full text-left px-5 py-2 text-sm font-bold text-gray-800 hover:bg-white/60 transition-colors">{deleteLabel}</button>}
                {onCopy && <button type="button" onClick={(e) => { e.stopPropagation(); onCopy(e); closeMenu(); }} className="w-full text-left px-5 py-2 text-sm font-bold text-gray-800 hover:bg-white/60 transition-colors">Make a copy</button>}
                {onDownload && <button type="button" onClick={(e) => { e.stopPropagation(); onDownload(); closeMenu(); }} className="w-full text-left px-5 py-2 text-sm font-bold text-gray-800 hover:bg-white/60 transition-colors">Download (.txt)</button>}
                {isEditing && onAutoTag && <button type="button" onClick={(e) => { e.stopPropagation(); onAutoTag(); closeMenu(); }} className="w-full text-left px-5 py-2 text-sm font-bold text-gray-800 hover:bg-white/60 transition-colors">Smart Auto-Tag</button>}

                <div className="h-px bg-gray-300/50 my-1 mx-3"></div>
                <button type="button" onClick={(e) => { e.stopPropagation(); setOpenMenu('label'); }} className="w-full text-left px-5 py-2 text-sm font-bold text-gray-800 hover:bg-white/60 transition-colors">Change labels</button>
                {onToggleChecklist && <button type="button" onClick={(e) => { e.stopPropagation(); onToggleChecklist(); closeMenu(); }} className="w-full text-left px-5 py-2 text-sm font-bold text-gray-800 hover:bg-white/60 transition-colors">{isChecklist ? 'Hide checkboxes' : 'Show checkboxes'}</button>}

                {!isEditing && (
                  <>
                    <button type="button" onClick={(e) => { e.stopPropagation(); setOpenMenu('more-font'); }} className="w-full text-left px-5 py-2 text-sm font-bold text-gray-800 hover:bg-white/60 transition-colors">Change font style</button>
                    {onTextSizeChange && <button type="button" onClick={(e) => { e.stopPropagation(); setOpenMenu('more-textsize'); }} className="w-full text-left px-5 py-2 text-sm font-bold text-gray-800 hover:bg-white/60 transition-colors">Text size</button>}
                    <button type="button" onClick={(e) => { e.stopPropagation(); setOpenMenu('more-textcolor'); }} className="w-full text-left px-5 py-2 text-sm font-bold text-gray-800 hover:bg-white/60 transition-colors">Text color</button>
                    <button type="button" onClick={(e) => { e.stopPropagation(); setOpenMenu('more-shape'); }} className="w-full text-left px-5 py-2 text-sm font-bold text-gray-800 hover:bg-white/60 transition-colors">Note shape</button>
                  </>
                )}

                {isEditing && onHistory && (
                  <>
                    <div className="h-px bg-gray-300/50 my-1 mx-3"></div>
                    <button type="button" onClick={(e) => { e.stopPropagation(); onHistory(); closeMenu(); }} className="w-full text-left px-5 py-2 text-sm font-bold text-gray-800 hover:bg-white/60 transition-colors">Version history</button>
                  </>
                )}
              </div>
            </div>
          )}

          {openMenu === 'more-font' && (
            <div className="absolute bottom-full right-0 md:left-0 md:right-auto mb-3 shadow-2xl rounded-3xl z-[90] w-72 sm:w-80 max-w-[calc(100vw-2rem)] max-h-64 overflow-y-auto custom-scrollbar border border-white/60 bg-white/20 backdrop-blur-xl" onClick={(e) => e.stopPropagation()}>
              <div className="relative z-10 p-2 grid grid-cols-2 gap-1.5">
                {fonts.map((font) => (
                  <button key={font.value} type="button" onMouseEnter={() => onFontHover && onFontHover(font.value)} onMouseLeave={() => onFontHover && onFontHover(null)} onClick={(e) => { e.stopPropagation(); onFontChange(font.value); if (onFontHover) onFontHover(null); closeMenu(); }} className={`w-full text-left px-3 py-2 rounded-xl transition-all font-bold ${font.value} ${currentFont === font.value ? 'bg-blue-600 text-white shadow-md scale-105' : 'text-gray-900 bg-white/40 hover:bg-white/80 border border-white/50'}`}>{font.name}</button>
                ))}
              </div>
            </div>
          )}

          {openMenu === 'more-textsize' && onTextSizeChange && (
            <div className="absolute bottom-full right-0 md:left-0 md:right-auto mb-3 shadow-2xl rounded-3xl z-[90] w-44 border border-white/40 overflow-hidden" style={getMenuThemeStyle()} onClick={(e) => e.stopPropagation()}>
              <div className="absolute inset-0 bg-white/85 backdrop-blur-2xl z-0"></div>
              <div className="relative z-10 py-2">
                <p className="text-[10px] font-extrabold text-gray-600 uppercase tracking-wider px-4 py-1">Text Size</p>
                {textSizes.map((sz) => (
                  <button key={sz.value} type="button" onMouseEnter={() => onTextSizeHover && onTextSizeHover(sz.value)} onMouseLeave={() => onTextSizeHover && onTextSizeHover(null)} onClick={(e) => { e.stopPropagation(); onTextSizeChange(sz.value); if (onTextSizeHover) onTextSizeHover(null); closeMenu(); }} className={`w-full text-left px-4 py-2 text-sm font-bold flex items-center justify-between hover:bg-white/60 transition-colors ${currentTextSize === sz.value ? 'text-blue-600 bg-blue-50/60' : 'text-gray-800'}`}>
                    <span>{sz.label}</span>
                    <span className="text-[10px] opacity-60">{sz.short}</span>
                  </button>
                ))}
              </div>
            </div>
          )}

          {openMenu === 'more-textcolor' && (
            <div className="absolute bottom-full right-0 md:left-0 md:right-auto mb-3 shadow-2xl rounded-3xl z-[90] w-52 border border-white/40 overflow-hidden" style={getMenuThemeStyle()} onClick={(e) => e.stopPropagation()}>
              <div className="absolute inset-0 bg-white/80 backdrop-blur-2xl z-0"></div>
              <div className="relative z-10 p-4 flex flex-wrap gap-2">
                <p className="text-[10px] font-extrabold text-gray-700 uppercase tracking-wider w-full mb-1">Text Color</p>
                {textColors.map((color) => <button key={color} type="button" onClick={() => { onTextColorChange(color); closeMenu(); }} className={`w-8 h-8 rounded-full border hover:scale-110 transition-transform ${currentTextColor === color ? 'border-blue-600 border-2 shadow-md' : 'border-gray-300'}`} style={{ backgroundColor: color }} />)}
                <div className="relative w-8 h-8 rounded-full overflow-hidden border border-gray-300 shadow-sm flex items-center justify-center bg-gray-50 hover:bg-gray-200 transition-colors" title="Custom Text Color"><span className="text-gray-500 font-bold leading-none mb-0.5">+</span><input type="color" value={isCustomTextColor ? currentTextColor : '#111827'} onChange={(e) => handleCustomTextColorPick(e.target.value)} onClick={(e) => e.stopPropagation()} className="absolute inset-0 w-full h-full cursor-pointer opacity-0" /></div>
              </div>
            </div>
          )}

          {openMenu === 'more-shape' && (
            <div className="absolute bottom-full right-0 md:left-0 md:right-auto mb-3 shadow-2xl rounded-3xl z-[90] w-40 border border-white/40 overflow-hidden" style={getMenuThemeStyle()} onClick={(e) => e.stopPropagation()}>
              <div className="absolute inset-0 bg-white/85 backdrop-blur-2xl z-0"></div>
              <div className="relative z-10 py-2">{shapes.map((shape) => <button key={shape.value} type="button" onClick={(e) => { e.stopPropagation(); onShapeChange(shape.value); closeMenu(); }} className={`w-full text-left px-5 py-2 text-sm font-bold hover:bg-white/60 transition-colors ${currentShape === shape.value ? 'text-blue-600' : 'text-gray-800'}`}>{shape.name}</button>)}</div>
            </div>
          )}
        </div>
      </div>

      {/* Compact Right Controls */}
      <div className="flex items-center gap-0.5 shrink-0 ml-auto pl-1">
        {isEditing && (
          <div className="flex items-center border-r border-gray-300/50 pr-1 mr-1">
            <button type="button" onClick={(e) => { e.stopPropagation(); onUndo(); }} disabled={!canUndo} className="text-gray-800 hover:text-blue-600 disabled:opacity-30 p-1.5 rounded-full hover:bg-black/5" title="Undo">
              <svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M3 7v6h6" /><path d="M21 17a9 9 0 0 0-9-9 9 9 0 0 0-6 2.3l-3 2.7" /></svg>
            </button>
            <button type="button" onClick={(e) => { e.stopPropagation(); onRedo(); }} disabled={!canRedo} className="text-gray-800 hover:text-blue-600 disabled:opacity-30 p-1.5 rounded-full hover:bg-black/5" title="Redo">
              <svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M21 7v6h-6" /><path d="M3 17a9 9 0 0 1 9-9 9 9 0 0 1 6 2.3l3 2.7" /></svg>
            </button>
          </div>
        )}
        {isEditing && lastEdited && <span className="text-[10px] sm:text-[11px] text-gray-500 font-bold mx-1.5 whitespace-nowrap hidden sm:inline-block">Edited {lastEdited}</span>}
        {isEditing && <button type="button" onClick={(e) => { e.stopPropagation(); onClose(e); }} className="ml-1 px-3.5 py-1 text-xs sm:text-sm font-extrabold text-white bg-gray-900 hover:bg-gray-800 rounded-full transition-colors shadow-sm">Close</button>}
      </div>

      {openMenu && <div className="fixed inset-0 z-50" onClick={(e) => { e.stopPropagation(); closeMenu(); }} />}
    </div>
  );
}