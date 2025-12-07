const API_URL = 'http://localhost:3000/movies';

// DOM refs
const movieListDiv = document.getElementById('movie-list');
const searchInput = document.getElementById('search-input');
const form = document.getElementById('add-movie-form');
const statusDiv = document.getElementById('status');
const refreshBtn = document.getElementById('refresh-btn');

// Modal refs
const modal = document.getElementById('modal');
const closeModalBtn = document.getElementById('close-modal');
const editForm = document.getElementById('edit-form');
const editId = document.getElementById('edit-id');
const editTitle = document.getElementById('edit-title');
const editYear = document.getElementById('edit-year');
const editGenre = document.getElementById('edit-genre');
const cancelEdit = document.getElementById('cancel-edit');

let allMovies = [];

// Utility: show status
function setStatus(msg, isError = false) {
  statusDiv.textContent = msg;
  statusDiv.style.color = isError ? '#ff4d4d' : '#4da6ff';
}

// Escape HTML
function escapeHtml(str) {
  return String(str || '').replace(/[&<>"']/g, s => ({
    '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;'
  })[s]);
}

// Fetch all movies
async function fetchMovies() {
  setStatus('Loading movies...');
  try {
    const res = await fetch(API_URL);
    if (!res.ok) throw new Error('Failed to fetch movies: ' + res.status);
    const movies = await res.json();
    allMovies = Array.isArray(movies) ? movies : [];
    renderMovies(allMovies);
    setStatus(`Loaded ${allMovies.length} movie(s).`);
  } catch (err) {
    setStatus('Error fetching movies. Is json-server running?', true);
    console.error(err);
  }
}

// Render movies
function renderMovies(moviesToDisplay) {
  movieListDiv.innerHTML = '';
  if (moviesToDisplay.length === 0) {
    movieListDiv.innerHTML = '<p>No movies found.</p>';
    return;
  }

  moviesToDisplay.forEach(movie => {
    const el = document.createElement('div');
    el.className = 'movie-item card';

    el.innerHTML = `
      <p>${escapeHtml(movie.title)} <span style="font-weight:400">(${movie.year})</span></p>
      <p style="margin:6px 0;color:var(--muted);font-weight:500">${escapeHtml(movie.genre || '—')}</p>

      <div class="movie-actions">
        <button class="small-btn edit-btn" data-action="edit" data-id="${movie.id}">Edit</button>
        <button class="small-btn delete-btn" data-action="delete" data-id="${movie.id}">Delete</button>
      </div>
    `;

    movieListDiv.appendChild(el);
  });
}

// Search with debounce
function debounce(fn, wait = 250) {
  let t;
  return (...args) => {
    clearTimeout(t);
    t = setTimeout(() => fn(...args), wait);
  };
}

searchInput.addEventListener('input', debounce(() => {
  const term = searchInput.value.trim().toLowerCase();
  if (!term) return renderMovies(allMovies);

  const filtered = allMovies.filter(m =>
    (m.title || '').toLowerCase().includes(term) ||
    (m.genre || '').toLowerCase().includes(term) ||
    String(m.year || '').includes(term)
  );

  renderMovies(filtered);
}, 200));

// Add movie
form.addEventListener('submit', async (e) => {
  e.preventDefault();
  const newMovie = {
    title: document.getElementById('title').value.trim(),
    genre: document.getElementById('genre').value.trim(),
    year: parseInt(document.getElementById('year').value, 10)
  };

  if (!newMovie.title || isNaN(newMovie.year)) {
    setStatus('Provide a valid title and year.', true);
    return;
  }

  try {
    const res = await fetch(API_URL, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(newMovie)
    });

    if (!res.ok) throw new Error('Failed to add movie');
    form.reset();
    await fetchMovies();
    setStatus('Movie added successfully.');
  } catch (err) {
    console.error(err);
    setStatus('Error adding movie.', true);
  }
});

// Delete / Edit Handling
movieListDiv.addEventListener('click', async (e) => {
  const btn = e.target.closest('button[data-action]');
  if (!btn) return;

  const id = btn.dataset.id; // KEEP AS STRING (IMPORTANT)

  const action = btn.dataset.action;

  if (action === 'delete') {
    if (!confirm('Delete this movie?')) return;

    try {
      const res = await fetch(`${API_URL}/${id}`, { method: 'DELETE' });
      if (!res.ok) throw new Error('Delete failed: ' + res.status);

      await fetchMovies();
      setStatus('Movie deleted.');
    } catch (err) {
      console.error(err);
      setStatus('Error deleting movie.', true);
    }

  } else if (action === 'edit') {
    openEditModal(id);
  }
});

// Open edit modal
function openEditModal(id) {
  const movie = allMovies.find(m => m.id == id);
  if (!movie) {
    setStatus('Movie not found.', true);
    return;
  }

  editId.value = movie.id;
  editTitle.value = movie.title;
  editYear.value = movie.year;
  editGenre.value = movie.genre;

  modal.setAttribute('aria-hidden', 'false');
}

// Close modal
function closeModal() {
  modal.setAttribute('aria-hidden', 'true');
}

closeModalBtn.addEventListener('click', closeModal);
cancelEdit.addEventListener('click', closeModal);

modal.addEventListener('click', (e) => {
  if (e.target === modal) closeModal();
});

// Save edits
editForm.addEventListener('submit', async (e) => {
  e.preventDefault();

  const id = editId.value; // STRING ID

  const updated = {
    id,
    title: editTitle.value.trim(),
    year: parseInt(editYear.value, 10),
    genre: editGenre.value.trim()
  };

  if (!updated.title || isNaN(updated.year)) {
    setStatus('Provide valid title and year.', true);
    return;
  }

  try {
    const res = await fetch(`${API_URL}/${id}`, {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(updated)
    });

    if (!res.ok) throw new Error('Failed to update');

    closeModal();
    await fetchMovies();
    setStatus('Movie updated.');
  } catch (err) {
    console.error(err);
    setStatus('Error updating movie.', true);
  }
});

// Refresh
refreshBtn.addEventListener('click', fetchMovies);

// Initial load
fetchMovies();
