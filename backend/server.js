const express = require('express');
const cors = require('cors');
const path = require('path');
require('dotenv').config();

const authRoutes = require('./routes/auth');
const doctorRoutes = require('./routes/doctors');
const departmentRoutes = require('./routes/departments');
const queueRoutes = require('./routes/queue');
const publicRoutes = require('./routes/public');

const app = express();
app.use(cors());
app.use(express.json({ limit: '1mb' }));

// Serve the existing MediCore frontend from the same local server.
// This means staff can open one local address even when the internet is down.
const frontendPath = path.join(__dirname, '..', 'frontend');
app.use(express.static(frontendPath));

app.get('/api/health', (req, res) => {
    res.json({
        status: 'ok',
        product: 'MediCore HMS',
        databaseMode: (process.env.DATABASE_MODE || 'local').toLowerCase()
    });
});

app.use('/api/auth', authRoutes);
app.use('/api/doctors', doctorRoutes);
app.use('/api/departments', departmentRoutes);
app.use('/api/queue', queueRoutes);
app.use('/api/public', publicRoutes);

app.get('*', (req, res) => {
    res.sendFile(path.join(frontendPath, 'index.html'));
});

const PORT = process.env.PORT || 3000;
const HOST = process.env.HOST || '0.0.0.0';
app.listen(PORT, HOST, () => {
    console.log(`MediCore HMS ready at http://localhost:${PORT}`);
    console.log('For other computers on the same hospital LAN, use this laptop/server IP with port ' + PORT);
});
