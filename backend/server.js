const express = require('express');
const cors = require('cors');
require('dotenv').config();

const authRoutes = require('./routes/auth');
const doctorRoutes = require('./routes/doctors');
const departmentRoutes = require('./routes/departments');
const queueRoutes = require('./routes/queue');
const publicRoutes = require('./routes/public');

const app = express();

app.use(cors()); // Frontend kisi bhi domain se call kar sake, isliye sabko allow kiya
app.use(express.json());

// Health check - server chal raha hai ya nahi, test karne ke liye
app.get('/', (req, res) => {
    res.json({ status: 'Hospital Queue API chal raha hai ✅' });
});

// Route groups
app.use('/api/auth', authRoutes);           // Hospital register/login
app.use('/api/doctors', doctorRoutes);       // Admin: doctors manage karo
app.use('/api/departments', departmentRoutes); // Admin: departments manage karo
app.use('/api/queue', queueRoutes);          // Admin: queue manage karo (call/complete)
app.use('/api/public', publicRoutes);        // Patients: bina login, queue join karo

const PORT = process.env.PORT || 3000;
app.listen(PORT, () => {
    console.log(`🚀 Server chal raha hai: http://localhost:${PORT}`);
});
