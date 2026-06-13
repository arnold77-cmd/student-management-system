/**
 * ================================================================
 *  EduTrack — Student Management System
 *  app.js — Frontend Logic (Vanilla JS / async-await)
 *
 *  Sections:
 *    1.  Constants & State
 *    2.  Utility Helpers
 *    3.  Toast Notifications
 *    4.  API Status Indicator
 *    5.  Statistics Updater
 *    6.  Fetch & Render Students
 *    7.  Form Handling (Add / Edit)
 *    8.  Delete Student
 *    9.  Edit Student (populate form)
 *   10.  Cancel Edit
 *   11.  Search / Filter
 *   12.  Initialisation
 * ================================================================
 */

/* ── 1. CONSTANTS & STATE ── */

const API_URL = "https://student-management-system-u8zl.onrender.com/api/students";
// Application state
const state = {
  students: [],       // All students from the server
  editingId: null,    // _id of the student currently being edited (null = add mode)
  searchQuery: '',    // Current search string
};

/* ── 2. UTILITY HELPERS ── */

/**
 * Get initials from a name string (up to 2 characters).
 * @param {string} name
 * @returns {string}
 */
function getInitials(name = '') {
  return name
    .trim()
    .split(/\s+/)
    .slice(0, 2)
    .map(word => word[0]?.toUpperCase() ?? '')
    .join('');
}

/**
 * Escape HTML to prevent XSS when inserting user data into innerHTML.
 * @param {string} str
 * @returns {string}
 */
function escapeHTML(str) {
  const div = document.createElement('div');
  div.textContent = String(str);
  return div.innerHTML;
}

/**
 * Format current time as a human-readable "Last updated" string.
 * @returns {string}
 */
function nowLabel() {
  return `Updated at ${new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}`;
}

/**
 * Show or hide the form-level loading spinner and disable/enable the submit button.
 * @param {boolean} loading
 */
function setFormLoading(loading) {
  const btn     = document.getElementById('submit-btn');
  const spinner = document.getElementById('form-spinner');
  btn.disabled  = loading;
  spinner.style.display = loading ? 'block' : 'none';
}

/* ── 3. TOAST NOTIFICATIONS ── */

/**
 * Display a toast notification.
 * @param {string} message  — Text to display.
 * @param {'success'|'error'|'info'} type
 * @param {number} duration — Auto-dismiss duration in ms (default 3500).
 */
function showToast(message, type = 'info', duration = 3500) {
  const container = document.getElementById('toast-container');

  // Icon SVGs per type
  const icons = {
    success: `<svg class="toast-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round">
                <path d="M22 11.08V12a10 10 0 1 1-5.93-9.14"/>
                <polyline points="22 4 12 14.01 9 11.01"/>
              </svg>`,
    error:   `<svg class="toast-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round">
                <circle cx="12" cy="12" r="10"/>
                <line x1="15" y1="9" x2="9" y2="15"/>
                <line x1="9" y1="9" x2="15" y2="15"/>
              </svg>`,
    info:    `<svg class="toast-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round">
                <circle cx="12" cy="12" r="10"/>
                <line x1="12" y1="8" x2="12" y2="12"/>
                <line x1="12" y1="16" x2="12.01" y2="16"/>
              </svg>`,
  };

  const toast = document.createElement('div');
  toast.className = `toast toast-${type}`;
  toast.setAttribute('role', 'alert');
  toast.innerHTML = `${icons[type] ?? icons.info}<span>${escapeHTML(message)}</span>`;

  container.appendChild(toast);

  // Auto-dismiss
  const dismiss = () => {
    toast.classList.add('toast-out');
    toast.addEventListener('animationend', () => toast.remove(), { once: true });
  };

  const timer = setTimeout(dismiss, duration);
  // Allow click to dismiss early
  toast.addEventListener('click', () => { clearTimeout(timer); dismiss(); });
}

/* ── 4. API STATUS INDICATOR ── */

/**
 * Set the navbar API status pill to online/offline.
 * @param {'online'|'offline'|'loading'} status
 */
function setApiStatus(status) {
  const dot   = document.getElementById('api-status-dot');
  const label = document.getElementById('api-status-label');

  dot.className   = `status-dot ${status === 'loading' ? '' : status}`;
  label.textContent = {
    online:  'API Connected',
    offline: 'API Unreachable',
    loading: 'Connecting…',
  }[status] ?? 'Unknown';
}

/* ── 5. STATISTICS UPDATER ── */

/**
 * Recalculate and render the dashboard stat cards from current state.students.
 */
function updateStats() {
  const students = state.students;
  const total    = students.length;

  // Unique departments (case-insensitive)
  const deptSet  = new Set(students.map(s => s.department?.trim().toLowerCase()));
  const depts    = deptSet.size;

  // Average age
  const avgAge   = total > 0
    ? (students.reduce((sum, s) => sum + Number(s.age || 0), 0) / total).toFixed(1)
    : '—';

  // Animate number update
  animateCounter('stat-total-val', total);
  animateCounter('stat-depts-val', depts);
  document.getElementById('stat-age-val').textContent = total > 0 ? avgAge : '—';
}

/**
 * Briefly scale-up a stat value to signal change.
 * @param {string} id   — Element ID to update.
 * @param {number} val  — New numeric value.
 */
function animateCounter(id, val) {
  const el = document.getElementById(id);
  el.textContent = val;
  el.style.transform = 'scale(1.15)';
  el.style.transition = 'transform 200ms ease';
  setTimeout(() => { el.style.transform = 'scale(1)'; }, 200);
}

/* ── 6. FETCH & RENDER STUDENTS ── */

/**
 * Fetch all students from the API and render them.
 * Shows the loading spinner while the request is in-flight.
 */
async function loadStudents() {
  // Show loading state
  document.getElementById('table-loading').style.display = 'flex';
  document.getElementById('students-grid').style.display = 'none';
  document.getElementById('empty-state').style.display   = 'none';
  setApiStatus('loading');

  try {
    const response = await fetch(API_BASE);

    if (!response.ok) throw new Error(`Server responded with ${response.status}`);

    const data     = await response.json();
    state.students = Array.isArray(data) ? data : [];

    setApiStatus('online');
    updateStats();
    renderStudents(state.students);

    // Timestamp
    document.getElementById('last-updated-label').textContent = nowLabel();

  } catch (error) {
    console.error('[EduTrack] loadStudents error:', error);
    setApiStatus('offline');

    // Still render empty state gracefully
    state.students = [];
    updateStats();
    renderStudents([]);
    showToast('Failed to connect to the API. Is the backend running?', 'error', 5000);
  } finally {
    document.getElementById('table-loading').style.display = 'none';
  }
}

/**
 * Render a list of student objects into the grid.
 * Applies the current search filter automatically.
 * @param {Array} students
 */
function renderStudents(students) {
  const grid       = document.getElementById('students-grid');
  const emptyState = document.getElementById('empty-state');
  const emptyTitle = document.getElementById('empty-title');
  const emptySub   = document.getElementById('empty-subtitle');

  // Apply search filter
  const query    = state.searchQuery.trim().toLowerCase();
  const filtered = query
    ? students.filter(s =>
        s.name?.toLowerCase().includes(query) ||
        s.department?.toLowerCase().includes(query) ||
        String(s.age).includes(query)
      )
    : students;

  if (filtered.length === 0) {
    grid.style.display       = 'none';
    emptyState.style.display = 'flex';

    if (query && students.length > 0) {
      // There are students but the search matched nothing
      emptyTitle.textContent = 'No results found';
      emptySub.textContent   = `No students match "${query}". Try a different search.`;
    } else {
      emptyTitle.textContent = 'No students yet';
      emptySub.textContent   = 'Add your first student using the form above.';
    }
    return;
  }

  emptyState.style.display = 'none';
  grid.style.display       = 'grid';

  // Build card HTML for each student
  grid.innerHTML = filtered.map((student, index) => buildStudentCard(student, index)).join('');
}

/**
 * Build the HTML string for a single student card.
 * @param {Object} student
 * @param {number} index — Used to stagger card animation.
 * @returns {string} HTML string
 */
function buildStudentCard(student, index) {
  const initials = getInitials(student.name);
  const name     = escapeHTML(student.name ?? 'Unknown');
  const age      = escapeHTML(student.age ?? '—');
  const dept     = escapeHTML(student.department ?? 'Unassigned');
  const shortId  = student._id ? student._id.slice(-6).toUpperCase() : '??????';

  return `
    <article
      class="student-card"
      role="listitem"
      style="animation-delay: ${index * 40}ms"
      data-id="${student._id}"
    >
      <!-- Card Top: Avatar + Name -->
      <div class="card-top">
        <div class="student-avatar" aria-hidden="true">${initials}</div>
        <div class="card-name-wrap">
          <p class="card-name" title="${name}">${name}</p>
          <p class="card-id">ID: ${shortId}</p>
        </div>
      </div>

      <!-- Meta Chips -->
      <div class="card-meta">
        <span class="chip chip-age" title="Age">
          <svg width="11" height="11" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
            <circle cx="12" cy="12" r="10"/><polyline points="12 6 12 12 16 14"/>
          </svg>
          Age ${age}
        </span>
        <span class="chip chip-dept" title="Department">
          <svg width="11" height="11" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
            <rect x="2" y="7" width="20" height="14" rx="2"/><path d="M16 21V5a2 2 0 0 0-2-2h-4a2 2 0 0 0-2 2v16"/>
          </svg>
          ${dept}
        </span>
      </div>

      <!-- Action Buttons -->
      <div class="card-actions">
        <button
          class="btn-icon btn-edit"
          onclick="startEdit('${student._id}')"
          title="Edit ${name}"
          aria-label="Edit ${name}"
        >
          <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round">
            <path d="M11 4H4a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2v-7"/>
            <path d="M18.5 2.5a2.121 2.121 0 0 1 3 3L12 15l-4 1 1-4 9.5-9.5z"/>
          </svg>
        </button>

        <button
          class="btn-icon btn-delete"
          onclick="deleteStudent('${student._id}', '${name}')"
          title="Delete ${name}"
          aria-label="Delete ${name}"
        >
          <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round">
            <polyline points="3 6 5 6 21 6"/>
            <path d="M19 6l-1 14a2 2 0 0 1-2 2H8a2 2 0 0 1-2-2L5 6"/>
            <path d="M10 11v6"/><path d="M14 11v6"/>
            <path d="M9 6V4a1 1 0 0 1 1-1h4a1 1 0 0 1 1 1v2"/>
          </svg>
        </button>
      </div>
    </article>
  `;
}

/* ── 7. FORM HANDLING (ADD / EDIT) ── */

/**
 * Validate the student form fields.
 * Clears previous errors, then checks each field.
 * @returns {Object|null} — {name, age, department} on success, null on failure.
 */
function validateForm() {
  // Clear existing errors
  ['name', 'age', 'department'].forEach(field => {
    document.getElementById(`error-${field}`).textContent = '';
    document.getElementById(`input-${field}`).classList.remove('input-error');
  });

  const name       = document.getElementById('input-name').value.trim();
  const age        = document.getElementById('input-age').value.trim();
  const department = document.getElementById('input-department').value.trim();
  let   valid      = true;

  if (!name || name.length < 2) {
    showFieldError('name', 'Please enter a valid full name (min. 2 characters).');
    valid = false;
  }

  const ageNum = Number(age);
  if (!age || isNaN(ageNum) || ageNum < 5 || ageNum > 100) {
    showFieldError('age', 'Age must be a number between 5 and 100.');
    valid = false;
  }

  if (!department || department.length < 2) {
    showFieldError('department', 'Please enter a department name (min. 2 characters).');
    valid = false;
  }

  if (!valid) return null;
  return { name, age: ageNum, department };
}

/**
 * Mark a field as invalid and display an error message beneath it.
 * @param {string} field — 'name' | 'age' | 'department'
 * @param {string} message
 */
function showFieldError(field, message) {
  document.getElementById(`error-${field}`).textContent = message;
  document.getElementById(`input-${field}`).classList.add('input-error');
}

/**
 * Form submit handler — delegates to addStudent() or updateStudent().
 * @param {Event} event
 */
async function handleFormSubmit(event) {
  event.preventDefault();

  const data = validateForm();
  if (!data) return;

  if (state.editingId) {
    await updateStudent(state.editingId, data);
  } else {
    await addStudent(data);
  }
}

/**
 * POST a new student to the API.
 * @param {{name: string, age: number, department: string}} data
 */
async function addStudent(data) {
  setFormLoading(true);

  try {
    const response = await fetch(API_BASE, {
      method:  'POST',
      headers: { 'Content-Type': 'application/json' },
      body:    JSON.stringify(data),
    });

    if (!response.ok) {
      const errData = await response.json().catch(() => ({}));
      throw new Error(errData.message ?? `Server error: ${response.status}`);
    }

    // Clear form
    resetForm();
    showToast(`"${data.name}" has been added successfully!`, 'success');
    await loadStudents(); // Re-fetch to get the server-assigned _id

  } catch (error) {
    console.error('[EduTrack] addStudent error:', error);
    showToast(error.message || 'Failed to add student. Please try again.', 'error');
  } finally {
    setFormLoading(false);
  }
}

/**
 * PUT updated data to the API for an existing student.
 * @param {string} id
 * @param {{name: string, age: number, department: string}} data
 */
async function updateStudent(id, data) {
  setFormLoading(true);

  try {
    const response = await fetch(`${API_BASE}/${id}`, {
      method:  'PUT',
      headers: { 'Content-Type': 'application/json' },
      body:    JSON.stringify(data),
    });

    if (!response.ok) {
      const errData = await response.json().catch(() => ({}));
      throw new Error(errData.message ?? `Server error: ${response.status}`);
    }

    cancelEdit();
    showToast(`"${data.name}" has been updated successfully!`, 'success');
    await loadStudents();

  } catch (error) {
    console.error('[EduTrack] updateStudent error:', error);
    showToast(error.message || 'Failed to update student. Please try again.', 'error');
  } finally {
    setFormLoading(false);
  }
}

/* ── 8. DELETE STUDENT ── */

/**
 * DELETE a student by ID after a brief confirmation toast.
 * @param {string} id
 * @param {string} name — Used in toast message.
 */
async function deleteStudent(id, name) {
  // Simple inline confirmation using a dedicated confirm toast
  const confirmed = window.confirm(`Delete "${name}"? This action cannot be undone.`);
  if (!confirmed) return;

  try {
    const response = await fetch(`${API_BASE}/${id}`, { method: 'DELETE' });

    if (!response.ok) {
      const errData = await response.json().catch(() => ({}));
      throw new Error(errData.message ?? `Server error: ${response.status}`);
    }

    showToast(`"${name}" has been removed.`, 'success');

    // If we were editing this student, cancel edit mode
    if (state.editingId === id) cancelEdit();

    await loadStudents();

  } catch (error) {
    console.error('[EduTrack] deleteStudent error:', error);
    showToast(error.message || 'Failed to delete student. Please try again.', 'error');
  }
}

/* ── 9. EDIT STUDENT (POPULATE FORM) ── */

/**
 * Switch the form to "Edit" mode, pre-filling it with the student's data.
 * @param {string} id
 */
function startEdit(id) {
  const student = state.students.find(s => s._id === id);
  if (!student) {
    showToast('Student not found — please refresh.', 'error');
    return;
  }

  state.editingId = id;

  // Populate inputs
  document.getElementById('input-name').value       = student.name ?? '';
  document.getElementById('input-age').value        = student.age ?? '';
  document.getElementById('input-department').value = student.department ?? '';

  // Update form UI labels
  document.getElementById('form-mode-icon').textContent  = '✎';
  document.getElementById('form-mode-label').textContent = `Editing: ${student.name}`;
  document.getElementById('submit-btn-text').textContent = 'Save Changes';
  document.getElementById('cancel-edit-btn').style.display = 'inline-flex';

  // Clear any previous validation errors
  ['name', 'age', 'department'].forEach(f => {
    document.getElementById(`error-${f}`).textContent = '';
    document.getElementById(`input-${f}`).classList.remove('input-error');
  });

  // Scroll to and focus the form
  document.getElementById('student-form').scrollIntoView({ behavior: 'smooth', block: 'start' });
  setTimeout(() => document.getElementById('input-name').focus(), 400);
}

/* ── 10. CANCEL EDIT ── */

/**
 * Exit edit mode and reset the form back to its default "Add" state.
 */
function cancelEdit() {
  state.editingId = null;
  resetForm();
  document.getElementById('form-mode-icon').textContent  = '✦';
  document.getElementById('form-mode-label').textContent = 'Add New Student';
  document.getElementById('submit-btn-text').textContent = 'Add Student';
  document.getElementById('cancel-edit-btn').style.display = 'none';
}

/**
 * Clear all form input values and validation states.
 */
function resetForm() {
  document.getElementById('student-form').reset();
  ['name', 'age', 'department'].forEach(f => {
    document.getElementById(`error-${f}`).textContent = '';
    document.getElementById(`input-${f}`).classList.remove('input-error');
  });
}

/* ── 11. SEARCH / FILTER ── */

/**
 * Update the search query in state and re-render the student grid.
 * No API call needed — filters from in-memory state.students.
 */
function handleSearch() {
  state.searchQuery = document.getElementById('search-input').value;
  renderStudents(state.students);
}

/* ── 12. INITIALISATION ── */

/**
 * Kick off the app when the DOM is ready.
 */
document.addEventListener('DOMContentLoaded', () => {
  loadStudents();
});

const cors = require("cors");

app.use(cors());