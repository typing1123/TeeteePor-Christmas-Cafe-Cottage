// Guests keep their own notes and prints on this browser, scoped by site path.
// In private browsing or when storage is full, the current visit still works.
(function () {
  const folder = new URL('.', location.href).pathname;
  const prefix = 'birthday-cafe-template:' + folder + ':';
  const limits = { notes: 80, photos: 6 };
  const noteStyles = new Set(['rose', 'butter', 'mint', 'heart']);
  let cached = {};
  function cleanNote(value) {
    const raw = typeof value === 'string' ? { title: '', text: value, style: 'rose' } : value || {};
    return {
      title: String(raw.title || '').trim().slice(0, 32),
      text: String(raw.text || '').trim().slice(0, 80),
      style: noteStyles.has(raw.style) ? raw.style : 'rose',
    };
  }
  function read(key) {
    if (cached[key]) return cached[key];
    try {
      const list = JSON.parse(localStorage.getItem(prefix + key) || '[]');
      cached[key] = Array.isArray(list)
        ? key === 'notes'
          ? list
              .filter((value) => typeof value === 'string' || (value && typeof value === 'object'))
              .map(cleanNote)
              .filter((note) => note.title || note.text)
              .slice(-limits[key])
          : list.filter((value) => typeof value === 'string' && /^data:image\/jpeg;base64,/.test(value)).slice(0, limits[key])
        : [];
    } catch {
      cached[key] = [];
    }
    return cached[key];
  }
  function write(key, values) {
    cached[key] = values;
    try {
      localStorage.setItem(prefix + key, JSON.stringify(values));
      return true;
    } catch {
      return false;
    }
  }
  window.addEventListener('storage', (event) => {
    if (!event.key) cached = {};
    else if (event.key.startsWith(prefix)) delete cached[event.key.slice(prefix.length)];
  });
  window.CafeGuestData = {
    ready: Promise.resolve(),
    getNotes: () => read('notes').map((note) => ({ ...note })),
    addNote: (note) => write('notes', [...read('notes'), cleanNote(note)].slice(-limits.notes)),
    updateNote: (index, note) => {
      const notes = read('notes').slice();
      if (!Number.isInteger(index) || index < 0 || index >= notes.length) return false;
      notes[index] = cleanNote(note);
      return write('notes', notes);
    },
    removeNote: (index) => {
      const notes = read('notes').slice();
      if (!Number.isInteger(index) || index < 0 || index >= notes.length) return false;
      notes.splice(index, 1);
      return write('notes', notes);
    },
    getPhotos: () => read('photos').slice(),
    setPhotos: (photos) => write('photos', photos.slice(0, limits.photos)),
  };
})();
