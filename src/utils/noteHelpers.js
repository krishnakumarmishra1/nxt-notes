export const formatTime = (dateString) => {
  if (!dateString) return '';
  const date = new Date(dateString);
  const today = new Date();
  if (
    date.getDate() === today.getDate() &&
    date.getMonth() === today.getMonth() &&
    date.getFullYear() === today.getFullYear()
  ) {
    return date.toLocaleTimeString('en-US', { hour: '2-digit', minute: '2-digit' });
  }
  return (
    date.toLocaleDateString('en-US', { month: 'short', day: 'numeric' }) +
    ', ' +
    date.toLocaleTimeString('en-US', { hour: '2-digit', minute: '2-digit' })
  );
};

export const getStats = (text, isChecklist, items) => {
  const str = isChecklist ? (items || []).map((i) => i.text).join(' ') : text || '';
  const cleanStr = str.trim();
  const words = cleanStr ? cleanStr.split(/\s+/).length : 0;
  const chars = str.length;
  return { words, chars };
};

export const getBgStyle = (color, bgImage) => {
  if (bgImage) {
    return {
      backgroundImage: `url(${bgImage})`,
      backgroundColor: color && !color.includes('gradient') ? color : '#ffffff',
    };
  }
  if (color && color.includes('gradient')) {
    return { backgroundImage: color };
  }
  return { backgroundColor: color || 'var(--app-bg, rgba(255,255,255,0.7))' };
};

export const getTextSizeClasses = (size = 'md') => {
  const map = {
    xs: {
      cardTitle: 'text-sm',
      cardBody: 'text-xs',
      modalTitle: 'text-lg sm:text-xl',
      modalBody: 'text-xs sm:text-sm',
    },
    sm: {
      cardTitle: 'text-base',
      cardBody: 'text-[13px]',
      modalTitle: 'text-xl sm:text-2xl',
      modalBody: 'text-sm sm:text-base',
    },
    md: {
      cardTitle: 'text-lg',
      cardBody: 'text-sm',
      modalTitle: 'text-2xl sm:text-3xl',
      modalBody: 'text-base sm:text-lg',
    },
    lg: {
      cardTitle: 'text-xl',
      cardBody: 'text-base',
      modalTitle: 'text-3xl sm:text-4xl',
      modalBody: 'text-lg sm:text-xl',
    },
    xl: {
      cardTitle: 'text-2xl',
      cardBody: 'text-lg',
      modalTitle: 'text-4xl sm:text-5xl',
      modalBody: 'text-xl sm:text-2xl',
    },
  };
  return map[size] || map.md;
};

export const downloadNoteAsTxt = (noteObj, showToast) => {
  const titleText = noteObj.title || 'Untitled Note';
  const bodyText = noteObj.is_checklist
    ? (noteObj.checklist_items || []).map((i) => `[${i.is_completed ? 'x' : ' '}] ${i.text}`).join('\n')
    : noteObj.content || '';
  const fullText = `${titleText}\n${'='.repeat(titleText.length)}\n\n${bodyText}\n\nLabels: ${(noteObj.labels || []).join(', ')}`;

  const blob = new Blob([fullText], { type: 'text/plain;charset=utf-8' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = `${titleText.replace(/[^a-z0-9]/gi, '_').toLowerCase()}.txt`;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);
  if (showToast) showToast('Note downloaded as .txt');
};

export const generateSmartTags = (title, content, checklistItems) => {
  const textToAnalyze = `${title || ''} ${content || ''} ${(checklistItems || []).map((i) => i.text).join(' ')}`;
  const text = textToAnalyze.toLowerCase();

  const rules = [
    { tag: 'Work', words: ['meeting', 'deadline', 'boss', 'client', 'report', 'office', 'task', 'project', 'code', 'bug'] },
    { tag: 'Groceries', words: ['buy', 'milk', 'bread', 'shop', 'market', 'store', 'grocery', 'vegetable', 'fruit', 'food'] },
    { tag: 'Ideas', words: ['idea', 'think', 'plan', 'innovate', 'maybe', 'create', 'build', 'startup'] },
    { tag: 'Personal', words: ['home', 'family', 'wife', 'husband', 'kids', 'gym', 'health', 'workout', 'diet'] },
    { tag: 'Finance', words: ['money', 'pay', 'bank', 'budget', 'salary', 'bill', 'expense', 'invest'] },
    { tag: 'Travel', words: ['flight', 'hotel', 'trip', 'travel', 'holiday', 'ticket', 'pack', 'beach', 'train'] },
  ];

  const foundTags = [];
  rules.forEach((r) => {
    if (r.words.some((w) => text.includes(w))) foundTags.push(r.tag);
  });

  return foundTags;
};