const HOST = window.location.hostname || 'localhost';
const API_URL = `http://${HOST}:5000/api/reports`;
let toastTimer = null;

document.addEventListener('DOMContentLoaded', () => {
  fetchReports();

  document.getElementById('searchInput')?.addEventListener('input', () => fetchReports());
  document.getElementById('filterType')?.addEventListener('change', () => fetchReports());
});

// Display notification banner for exactly 5 seconds (5000 ms)
function showToast(message, isError = false) {
  const toast = document.getElementById('toast');
  if (!toast) return;

  toast.innerText = message;
  toast.style.backgroundColor = isError ? '#e53e3e' : '#38a169';
  toast.style.display = 'block';

  // Clear existing timers to guarantee a full 5-second display period
  if (toastTimer) {
    clearTimeout(toastTimer);
  }

  toastTimer = setTimeout(() => {
    toast.style.display = 'none';
  }, 5000);
}

async function fetchReports(highlightId = null) {
  const searchInput = document.getElementById('searchInput');
  const filterType = document.getElementById('filterType');

  const search = searchInput ? searchInput.value : '';
  const type = filterType ? filterType.value : '';

  try {
    const query = new URLSearchParams({ search, type }).toString();
    const res = await fetch(`${API_URL}?${query}`);

    if (!res.ok) throw new Error(`HTTP ${res.status}`);

    const reports = await res.json();
    renderReports(reports, highlightId);
  } catch (err) {
    console.error('Fetch error:', err);
    showToast(`Cannot connect to server at http://${HOST}:5000`, true);
  }
}

function renderReports(reports, highlightId = null) {
  const list = document.getElementById('reportList');
  if (!list) return;

  list.innerHTML = '';

  if (!reports || reports.length === 0) {
    list.innerHTML = '<p style="padding: 15px; text-align: center; color: #666;">No reported incidents found.</p>';
    return;
  }

  reports.forEach(report => {
    const card = document.createElement('div');
    const isNew = report.id === highlightId;

    card.className = `report-card ${isNew ? 'new-report' : ''}`;
    card.id = `report-${report.id}`;

    card.innerHTML = `
      <div>
        <h3>${escapeHtml(report.incidentType)} - ₹${escapeHtml(String(report.amount))}</h3>
        <p><strong>Reporter:</strong> ${escapeHtml(report.reporterName)} (${escapeHtml(report.contact)})</p>
        <p><strong>Txn ID:</strong> ${escapeHtml(report.transactionId)} | <strong>Date:</strong> ${escapeHtml(report.incidentDate)}</p>
        <p><strong>Status:</strong> <span class="status-${escapeHtml(report.status)}">${escapeHtml(report.status)}</span></p>
        <p><strong>Details:</strong> ${escapeHtml(report.description)}</p>
      </div>
      <div>
        <button onclick="toggleStatus('${report.id}', '${report.status}')" style="background: #3182ce; margin-right: 5px; cursor: pointer; padding: 6px 12px; border: none; color: white; border-radius: 4px;">
          ${report.status === 'Pending' ? 'Resolve' : 'Reopen'}
        </button>
        <button onclick="deleteReport('${report.id}')" style="background: #e53e3e; cursor: pointer; padding: 6px 12px; border: none; color: white; border-radius: 4px;">Delete</button>
      </div>
    `;
    list.appendChild(card);
  });

  if (highlightId) {
    const newElement = document.getElementById(`report-${highlightId}`);
    if (newElement) {
      newElement.scrollIntoView({ behavior: 'smooth', block: 'center' });
    }
  }
}

async function handleFormSubmit(e) {
  // Prevent form submit page reload completely
  if (e) {
    e.preventDefault();
    e.stopPropagation();
  }

  const data = {
    reporterName: document.getElementById('reporterName').value.trim(),
    contact: document.getElementById('contact').value.trim(),
    incidentDate: document.getElementById('incidentDate').value,
    transactionId: document.getElementById('transactionId').value.trim(),
    amount: document.getElementById('amount').value,
    incidentType: document.getElementById('incidentType').value,
    description: document.getElementById('description').value.trim(),
  };

  try {
    const res = await fetch(API_URL, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(data)
    });

    const result = await res.json();

    if (res.ok) {
      showToast('Report submitted successfully!');
      document.getElementById('fraudForm').reset();
      fetchReports(result.report.id);
    } else {
      showToast(result.error || 'Failed to submit report.', true);
    }
  } catch (err) {
    console.error('Submit error:', err);
    showToast('Failed to connect to backend server.', true);
  }

  return false;
}

async function toggleStatus(id, currentStatus) {
  const newStatus = currentStatus === 'Pending' ? 'Resolved' : 'Pending';
  try {
    const res = await fetch(`${API_URL}/${id}`, {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ status: newStatus })
    });
    if (res.ok) {
      showToast(`Report status updated to ${newStatus}`);
      fetchReports();
    } else {
      showToast('Failed to update status.', true);
    }
  } catch (err) {
    showToast('Network error while updating status.', true);
  }
}

async function deleteReport(id) {
  if (!confirm('Are you sure you want to delete this report?')) return;
  try {
    const res = await fetch(`${API_URL}/${id}`, { method: 'DELETE' });
    if (res.ok) {
      showToast('Report deleted successfully.');
      fetchReports();
    } else {
      showToast('Failed to delete report.', true);
    }
  } catch (err) {
    showToast('Network error while deleting report.', true);
  }
}

function escapeHtml(str) {
  return String(str || '').replace(/[&<>"']/g, (m) => ({
    '&': '&amp;',
    '<': '&lt;',
    '>': '&gt;',
    '"': '&quot;',
    "'": '&#39;'
  })[m]);
}