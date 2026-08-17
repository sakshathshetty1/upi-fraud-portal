const express = require('express');
const cors = require('cors');
const fs = require('fs');
const path = require('path');

const app = express();
const PORT = 5000;

const DATA_DIR = path.join(__dirname, 'data');
const DATA_FILE = path.join(DATA_DIR, 'reports.json');

app.use(cors());
app.use(express.json());

// Auto-create directory and storage file on startup
if (!fs.existsSync(DATA_DIR)) {
  fs.mkdirSync(DATA_DIR, { recursive: true });
}
if (!fs.existsSync(DATA_FILE)) {
  fs.writeFileSync(DATA_FILE, '[]', 'utf8');
}

const readReports = () => {
  try {
    const fileData = fs.readFileSync(DATA_FILE, 'utf8');
    return JSON.parse(fileData || '[]');
  } catch (err) {
    console.error('Error reading reports file:', err);
    return [];
  }
};

const writeReports = (data) => {
  try {
    fs.writeFileSync(DATA_FILE, JSON.stringify(data, null, 2), 'utf8');
  } catch (err) {
    console.error('Error writing reports file:', err);
  }
};

app.get('/api/reports', (req, res) => {
  let reports = readReports();
  const { search, type, status } = req.query;

  if (search) {
    const query = search.toLowerCase();
    reports = reports.filter(r =>
      (r.description && r.description.toLowerCase().includes(query)) ||
      (r.transactionId && r.transactionId.toLowerCase().includes(query)) ||
      (r.reporterName && r.reporterName.toLowerCase().includes(query))
    );
  }
  if (type) {
    reports = reports.filter(r => r.incidentType === type);
  }
  if (status) {
    reports = reports.filter(r => r.status === status);
  }

  res.status(200).json(reports);
});

app.get('/api/reports/:id', (req, res) => {
  const reports = readReports();
  const report = reports.find(r => r.id === req.params.id);
  if (!report) return res.status(404).json({ error: 'Report not found' });
  res.status(200).json(report);
});

app.post('/api/reports', (req, res) => {
  const { reporterName, contact, incidentDate, transactionId, amount, incidentType, description } = req.body;

  if (!reporterName || !contact || !transactionId || !amount) {
    return res.status(400).json({ error: 'Missing required fields. Please complete all fields.' });
  }

  const reports = readReports();
  const newReport = {
    id: `RPT-${Date.now()}`,
    reporterName,
    contact,
    incidentDate: incidentDate || new Date().toISOString().split('T')[0],
    transactionId,
    amount: parseFloat(amount),
    incidentType: incidentType || 'Other',
    description: description || '',
    status: 'Pending',
    createdAt: new Date().toISOString()
  };

  reports.push(newReport);
  writeReports(reports);
  res.status(201).json({ message: 'Report submitted successfully', report: newReport });
});

app.put('/api/reports/:id', (req, res) => {
  const reports = readReports();
  const index = reports.findIndex(r => r.id === req.params.id);

  if (index === -1) return res.status(404).json({ error: 'Report not found' });

  reports[index] = { ...reports[index], ...req.body, updatedAt: new Date().toISOString() };
  writeReports(reports);
  res.status(200).json({ message: 'Report updated successfully', report: reports[index] });
});

app.delete('/api/reports/:id', (req, res) => {
  let reports = readReports();
  const filtered = reports.filter(r => r.id !== req.params.id);

  if (reports.length === filtered.length) {
    return res.status(404).json({ error: 'Report not found' });
  }

  writeReports(filtered);
  res.status(200).json({ message: 'Report deleted successfully' });
});

app.listen(PORT, () => console.log(`Server running on http://localhost:${PORT}`));