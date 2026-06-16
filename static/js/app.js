// Global State
let releaseNotes = [];
let activeFilters = {
  search: '',
  category: 'All'
};

// UI Elements
const notesContainer = document.getElementById('notes-container');
const emptyState = document.getElementById('empty-state');
const searchInput = document.getElementById('search-input');
const searchClearBtn = document.getElementById('search-clear-btn');
const refreshBtn = document.getElementById('refresh-btn');
const syncStatus = document.getElementById('sync-status');
const statusText = document.getElementById('status-text');
const lastUpdatedTime = document.getElementById('last-updated-time');
const totalCountVal = document.getElementById('total-count-val');
const feedResultsTitle = document.getElementById('feed-results-title');
const feedResultsSubtitle = document.getElementById('feed-results-subtitle');
const resetFiltersBtn = document.getElementById('reset-filters-btn');

// Category filter elements
const categoryChips = document.querySelectorAll('.filter-chip');
const countElements = {
  All: document.getElementById('count-all'),
  Feature: document.getElementById('count-feature'),
  Changed: document.getElementById('count-changed'),
  Issue: document.getElementById('count-issue'),
  Deprecation: document.getElementById('count-deprecation'),
  General: document.getElementById('count-general')
};

// Modal Elements
const tweetModal = document.getElementById('tweet-modal');
const tweetTextarea = document.getElementById('tweet-textarea');
const charCounter = document.getElementById('char-counter');
const progressCircle = document.getElementById('progress-circle');
const tweetWarning = document.getElementById('tweet-warning');
const submitTweetBtn = document.getElementById('submit-tweet-btn');
const cancelTweetBtn = document.getElementById('cancel-tweet-btn');
const closeModalBtn = document.getElementById('close-modal-btn');
const previewBadge = document.getElementById('preview-badge');
const previewDate = document.getElementById('preview-date');
const previewText = document.getElementById('preview-text');

// SVG progress ring configuration
const circleRadius = 9;
const circleCircumference = 2 * Math.PI * circleRadius;
if (progressCircle) {
  progressCircle.style.strokeDasharray = `${circleCircumference} ${circleCircumference}`;
  progressCircle.style.strokeDashoffset = circleCircumference;
}

// -------------------------------------------------------------
// Fetch & Load Release Notes
// -------------------------------------------------------------

async function loadReleaseNotes(forceRefresh = false) {
  // Set UI state to Loading
  setLoadingState(true);
  
  try {
    const url = `/api/notes${forceRefresh ? '?refresh=true' : ''}`;
    const response = await fetch(url);
    if (!response.ok) {
      throw new Error(`HTTP error! status: ${response.status}`);
    }
    const data = await response.json();
    
    if (data.success) {
      releaseNotes = data.notes;
      
      // Update last updated timestamp
      if (data.last_updated) {
        const date = new Date(data.last_updated * 1000);
        lastUpdatedTime.textContent = date.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }) + ' ' + date.toLocaleDateString();
      }
      
      // Update sidebar category counts based on full dataset
      updateCounts();
      
      // Render the notes list
      renderNotes();
      
      // Clear loading state
      setSyncStatus('idle', 'Synced');
    } else {
      throw new Error(data.error || 'Failed to parse release notes.');
    }
  } catch (error) {
    console.error('Error fetching release notes:', error);
    setSyncStatus('error-status', 'Sync failed');
    feedResultsSubtitle.textContent = 'Failed to load updates from the Google Cloud feed.';
    
    // Check if we still got notes (fallback cache from server)
    if (releaseNotes.length > 0) {
      renderNotes();
    } else {
      notesContainer.innerHTML = `
        <div class="empty-state">
          <svg viewBox="0 0 24 24" width="48" height="48" stroke="var(--danger)" stroke-width="1.5" fill="none">
            <polygon points="7.86 2 16.14 2 22 7.86 22 16.14 16.14 22 7.86 22 2 16.14 2 7.86 7.86 2"/>
            <line x1="12" y1="8" x2="12" y2="12"/>
            <line x1="12" y1="16" x2="12.01" y2="16"/>
          </svg>
          <h3>Connection Error</h3>
          <p>Failed to connect to the backend server. Please verify Flask is running.</p>
          <button onclick="window.loadReleaseNotes(true)" class="btn-primary">Try Again</button>
        </div>
      `;
    }
  } finally {
    setLoadingState(false);
  }
}

function setLoadingState(isLoading) {
  if (isLoading) {
    refreshBtn.classList.add('loading');
    refreshBtn.disabled = true;
    setSyncStatus('syncing', 'Syncing...');
    
    // Render Skeletons
    notesContainer.innerHTML = Array(3).fill(0).map(() => `
      <div class="skeleton-card">
        <div class="skeleton-header">
          <div class="skeleton-pill"></div>
          <div class="skeleton-date"></div>
        </div>
        <div class="skeleton-body">
          <div class="skeleton-line width-90"></div>
          <div class="skeleton-line width-100"></div>
          <div class="skeleton-line width-60"></div>
        </div>
        <div class="skeleton-footer"></div>
      </div>
    `).join('');
    emptyState.hidden = true;
  } else {
    refreshBtn.classList.remove('loading');
    refreshBtn.disabled = false;
  }
}

function setSyncStatus(type, message) {
  syncStatus.className = `sync-status ${type}`;
  statusText.textContent = message;
}

// -------------------------------------------------------------
// Rendering & Filtering Logic
// -------------------------------------------------------------

function renderNotes() {
  const filtered = releaseNotes.filter(note => {
    // 1. Search filter
    const matchesSearch = !activeFilters.search || 
      note.text.toLowerCase().includes(activeFilters.search.toLowerCase()) ||
      note.date.toLowerCase().includes(activeFilters.search.toLowerCase()) ||
      note.type.toLowerCase().includes(activeFilters.search.toLowerCase());
      
    // 2. Category filter
    const matchesCategory = activeFilters.category === 'All' || 
      note.type.toLowerCase() === activeFilters.category.toLowerCase();
      
    return matchesSearch && matchesCategory;
  });
  
  totalCountVal.textContent = releaseNotes.length;
  
  // Update header text
  if (activeFilters.category === 'All') {
    feedResultsTitle.textContent = 'All Release Notes';
  } else {
    feedResultsTitle.textContent = `${activeFilters.category} Updates`;
  }
  
  if (activeFilters.search) {
    feedResultsSubtitle.textContent = `Showing ${filtered.length} of ${releaseNotes.length} updates matching "${activeFilters.search}"`;
  } else {
    feedResultsSubtitle.textContent = `Showing ${filtered.length} of ${releaseNotes.length} updates`;
  }

  // Handle empty state
  if (filtered.length === 0) {
    notesContainer.innerHTML = '';
    emptyState.hidden = false;
    return;
  }
  
  emptyState.hidden = true;
  
  // Build and render cards
  notesContainer.innerHTML = filtered.map((note, index) => {
    const badgeClass = getBadgeClass(note.type);
    
    return `
      <article class="note-card" style="animation-delay: ${index * 0.05}s" id="${note.id}">
        <div class="card-header">
          <div class="card-meta">
            <span class="badge ${badgeClass}">${note.type}</span>
            <time class="date-text" datetime="${note.date_iso}">${note.date}</time>
          </div>
        </div>
        <div class="card-content">
          ${note.html}
        </div>
        <div class="card-actions">
          ${note.link ? `
            <a href="${note.link}" target="_blank" rel="noopener noreferrer" class="btn-secondary" title="Open source documentation">
              <svg viewBox="0 0 24 24" width="14" height="14" stroke="currentColor" stroke-width="2" fill="none" stroke-linecap="round" stroke-linejoin="round">
                <path d="M18 13v6a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h6M15 3h6v6M10 14L21 3"/>
              </svg>
              <span>View Source</span>
            </a>
          ` : ''}
          <button class="btn-tweet" onclick="window.openTweetComposer('${note.id}')" title="Tweet about this update">
            <svg class="icon-x" viewBox="0 0 24 24" width="14" height="14" fill="currentColor">
              <path d="M18.244 2.25h3.308l-7.227 8.26 8.502 11.24H16.17l-5.214-6.817L4.99 21.75H1.68l7.73-8.835L1.254 2.25H8.08l4.713 6.231zm-1.161 17.52h1.833L7.084 4.126H5.117z"/>
            </svg>
            <span>Tweet</span>
          </button>
        </div>
      </article>
    `;
  }).join('');
}

function getBadgeClass(type) {
  const t = type.toLowerCase();
  if (t === 'feature') return 'feature';
  if (t === 'changed') return 'changed';
  if (t === 'issue') return 'issue';
  if (t === 'deprecation' || t === 'deprecated') return 'deprecation';
  return 'general';
}

function updateCounts() {
  const counts = {
    All: releaseNotes.length,
    Feature: 0,
    Changed: 0,
    Issue: 0,
    Deprecation: 0,
    General: 0
  };
  
  releaseNotes.forEach(note => {
    const t = note.type;
    if (counts.hasOwnProperty(t)) {
      counts[t]++;
    } else {
      counts.General++;
    }
  });
  
  // Update counts in DOM
  Object.keys(counts).forEach(key => {
    if (countElements[key]) {
      countElements[key].textContent = counts[key];
    }
  });
}

// -------------------------------------------------------------
// Tweet Composer & Modal
// -------------------------------------------------------------

function generateTweetTemplate(note) {
  const dateStr = note.date;
  const typeStr = note.type.toUpperCase();
  const rawText = note.text;
  const linkStr = note.link || 'https://docs.cloud.google.com/bigquery/docs/release-notes';
  
  const header = `📢 BigQuery Update (${dateStr}): [${typeStr}] `;
  const linkSection = `\n\nRead more: ${linkStr}`;
  const hashtags = `\n\n#BigQuery #GoogleCloud`;
  
  // Calculate remaining characters for the main body
  const fixedLength = header.length + linkSection.length + hashtags.length;
  const maxBodyLength = 280 - fixedLength;
  
  let body = rawText;
  if (body.length > maxBodyLength) {
    // Truncate to fit within standard character count
    body = body.substring(0, maxBodyLength - 3) + "...";
  }
  
  return `${header}${body}${linkSection}${hashtags}`;
}

window.openTweetComposer = function(noteId) {
  const note = releaseNotes.find(n => n.id === noteId);
  if (!note) return;
  
  // Prefill content
  const draft = generateTweetTemplate(note);
  tweetTextarea.value = draft;
  
  // Populate preview card
  previewBadge.textContent = note.type;
  previewBadge.className = `badge ${getBadgeClass(note.type)}`;
  previewDate.textContent = note.date;
  previewText.textContent = note.text;
  
  // Open dialog modal
  tweetModal.showModal();
  
  // Set initial character counting
  updateCharCount();
  
  // Focus textarea at the end
  tweetTextarea.focus();
  tweetTextarea.setSelectionRange(draft.length, draft.length);
};

function updateCharCount() {
  const text = tweetTextarea.value;
  const count = text.length;
  const limit = 280;
  
  charCounter.textContent = `${count} / ${limit}`;
  
  // Update visual progress circle
  if (progressCircle) {
    const percent = Math.min(count / limit, 1);
    const offset = circleCircumference - percent * circleCircumference;
    progressCircle.style.strokeDashoffset = offset;
    
    // Color transitions based on character warnings
    if (count > limit) {
      progressCircle.style.stroke = 'var(--danger)';
      charCounter.style.color = 'var(--danger)';
      tweetWarning.hidden = false;
      submitTweetBtn.disabled = true;
    } else if (count > limit - 20) {
      progressCircle.style.stroke = 'var(--warning)';
      charCounter.style.color = 'var(--warning)';
      tweetWarning.hidden = true;
      submitTweetBtn.disabled = false;
    } else {
      progressCircle.style.stroke = 'var(--primary)';
      charCounter.style.color = 'var(--text-muted)';
      tweetWarning.hidden = true;
      submitTweetBtn.disabled = false;
    }
  }
}

function handleTweetSubmit() {
  const text = tweetTextarea.value;
  if (text.length > 280) {
    alert('Your post is too long for X. Please shorten it.');
    return;
  }
  
  const twitterIntentUrl = `https://twitter.com/intent/tweet?text=${encodeURIComponent(text)}`;
  window.open(twitterIntentUrl, '_blank', 'noopener,noreferrer');
  tweetModal.close();
}

// -------------------------------------------------------------
// Event Listeners & Setup
// -------------------------------------------------------------

function init() {
  // 1. Fetch data on load
  loadReleaseNotes();
  
  // 2. Refresh Button
  refreshBtn.addEventListener('click', () => loadReleaseNotes(true));
  
  // 3. Search Filter
  searchInput.addEventListener('input', (e) => {
    activeFilters.search = e.target.value.trim();
    if (activeFilters.search) {
      searchClearBtn.hidden = false;
    } else {
      searchClearBtn.hidden = true;
    }
    renderNotes();
  });
  
  searchClearBtn.addEventListener('click', () => {
    searchInput.value = '';
    activeFilters.search = '';
    searchClearBtn.hidden = true;
    searchInput.focus();
    renderNotes();
  });
  
  // 4. Category Filters
  categoryChips.forEach(chip => {
    chip.addEventListener('click', () => {
      // Deactivate siblings
      categoryChips.forEach(c => c.classList.remove('active'));
      // Activate this
      chip.classList.add('active');
      
      activeFilters.category = chip.getAttribute('data-type');
      renderNotes();
    });
  });
  
  // 5. Reset Filters (Empty State)
  resetFiltersBtn.addEventListener('click', () => {
    searchInput.value = '';
    activeFilters.search = '';
    searchClearBtn.hidden = true;
    
    categoryChips.forEach(c => c.classList.remove('active'));
    document.querySelector('.filter-chip[data-type="All"]').classList.add('active');
    activeFilters.category = 'All';
    
    renderNotes();
  });
  
  // 6. Tweet Modal listeners
  tweetTextarea.addEventListener('input', updateCharCount);
  submitTweetBtn.addEventListener('click', handleTweetSubmit);
  cancelTweetBtn.addEventListener('click', () => tweetModal.close());
  closeModalBtn.addEventListener('click', () => tweetModal.close());
  
  // 7. Fallback for Dialog Light Dismiss (Esc key is handled natively)
  if (!('closedBy' in HTMLDialogElement.prototype)) {
    tweetModal.addEventListener('click', (event) => {
      // If user clicked the backdrop, event.target is the dialog element itself
      if (event.target !== tweetModal) return;
      
      const rect = tweetModal.getBoundingClientRect();
      const isClickInside = (
        rect.top <= event.clientY &&
        event.clientY <= rect.top + rect.height &&
        rect.left <= event.clientX &&
        event.clientX <= rect.left + rect.width
      );
      
      if (!isClickInside) {
        tweetModal.close();
      }
    });
  }
}

// Run application setup
document.addEventListener('DOMContentLoaded', init);
