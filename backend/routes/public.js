const express = require('express');
const router = express.Router();
const pool = require('../config/db');

// GET /api/public/hospitals/:hospitalId/doctors - Aaj ke available doctors (patient ke liye)
router.get('/hospitals/:hospitalId/doctors', async (req, res) => {
    try {
        const result = await pool.query(
            `SELECT d.id, d.name, dep.name AS department_name
             FROM doctors d
             LEFT JOIN departments dep ON d.department_id = dep.id
             WHERE d.hospital_id = $1 AND d.is_active = true
             ORDER BY d.name`,
            [req.params.hospitalId]
        );
        res.json(result.rows);
    } catch (err) {
        console.error(err);
        res.status(500).json({ error: 'Doctors fetch nahi ho paaye.' });
    }
});

// GET /api/public/hospitals/:hospitalId/doctors/:doctorId/slots - Aaj ke available time slots
router.get('/hospitals/:hospitalId/doctors/:doctorId/slots', async (req, res) => {
    try {
        const docResult = await pool.query(
            `SELECT work_start, work_end, slot_duration_minutes FROM doctors
             WHERE id = $1 AND hospital_id = $2`,
            [req.params.doctorId, req.params.hospitalId]
        );
        if (docResult.rows.length === 0) return res.status(404).json({ error: 'Doctor nahi mila.' });
        const { work_start, work_end, slot_duration_minutes } = docResult.rows[0];

        // Already booked slots nikaalo (aaj ke liye, cancelled chhod ke)
        const bookedResult = await pool.query(
            `SELECT slot_time FROM queue_entries
             WHERE hospital_id = $1 AND doctor_id = $2 AND created_at::date = CURRENT_DATE
             AND slot_time IS NOT NULL AND status != 'cancelled'`,
            [req.params.hospitalId, req.params.doctorId]
        );
        const bookedTimes = new Set(bookedResult.rows.map(r => r.slot_time.slice(0, 5)));

        // Saare possible slots generate karo start se end tak, duration ke hisaab se
        const slots = [];
        const [startH, startM] = work_start.split(':').map(Number);
        const [endH, endM] = work_end.split(':').map(Number);
        let current = startH * 60 + startM;
        const end = endH * 60 + endM;

        while (current < end) {
            const h = String(Math.floor(current / 60)).padStart(2, '0');
            const m = String(current % 60).padStart(2, '0');
            const timeStr = `${h}:${m}`;
            slots.push({ time: timeStr, available: !bookedTimes.has(timeStr) });
            current += slot_duration_minutes;
        }

        res.json(slots);
    } catch (err) {
        console.error(err);
        res.status(500).json({ error: 'Slots fetch nahi ho paaye.' });
    }
});

// POST /api/public/queue/join - Patient queue join kare (time slot ke saath)
router.post('/queue/join', async (req, res) => {
    const { hospital_id, doctor_id, patient_name, patient_phone, slot_time } = req.body;

    if (!hospital_id || !doctor_id || !patient_name || !patient_phone || !slot_time) {
        return res.status(400).json({ error: 'Saari details aur time slot bharna zaroori hai.' });
    }

    try {
        // Check karo ye slot pehle se book toh nahi
        const existing = await pool.query(
            `SELECT id FROM queue_entries
             WHERE hospital_id = $1 AND doctor_id = $2 AND created_at::date = CURRENT_DATE
             AND slot_time = $3 AND status != 'cancelled'`,
            [hospital_id, doctor_id, slot_time]
        );
        if (existing.rows.length > 0) {
            return res.status(400).json({ error: 'Ye time slot abhi abhi kisi aur ne book kar liya. Doosra time chuno.' });
        }

        // Aaj ka agla token number nikaalo (is doctor ke liye, aaj ki date mein)
        const tokenResult = await pool.query(
            `SELECT COALESCE(MAX(token_number), 0) + 1 AS next_token
             FROM queue_entries
             WHERE hospital_id = $1 AND doctor_id = $2 AND created_at::date = CURRENT_DATE`,
            [hospital_id, doctor_id]
        );
        const nextToken = tokenResult.rows[0].next_token;

        const result = await pool.query(
            `INSERT INTO queue_entries (hospital_id, doctor_id, patient_name, patient_phone, token_number, slot_time)
             VALUES ($1, $2, $3, $4, $5, $6) RETURNING *`,
            [hospital_id, doctor_id, patient_name, patient_phone, nextToken, slot_time]
        );

        res.status(201).json(result.rows[0]);
    } catch (err) {
        console.error(err);
        res.status(500).json({ error: 'Appointment book nahi ho paayi.' });
    }
});

// GET /api/public/queue/status/:entryId - Patient apna live status check kare
router.get('/queue/status/:entryId', async (req, res) => {
    try {
        const entryResult = await pool.query(
            `SELECT * FROM queue_entries WHERE id = $1`,
            [req.params.entryId]
        );
        if (entryResult.rows.length === 0) {
            return res.status(404).json({ error: 'Entry nahi mili.' });
        }
        const entry = entryResult.rows[0];

        // Kitne log aage hain (same doctor, same din, waiting status, chhota token number)
        const aheadResult = await pool.query(
            `SELECT COUNT(*) AS people_ahead FROM queue_entries
             WHERE hospital_id = $1 AND doctor_id = $2 AND created_at::date = CURRENT_DATE
             AND status = 'waiting' AND token_number < $3`,
            [entry.hospital_id, entry.doctor_id, entry.token_number]
        );

        res.json({ ...entry, people_ahead: parseInt(aheadResult.rows[0].people_ahead) });
    } catch (err) {
        console.error(err);
        res.status(500).json({ error: 'Status fetch nahi ho paaya.' });
    }
});

// GET /api/public/patient/history/:phone - Patient ki purani saari visits (kisi bhi hospital ki)
router.get('/patient/history/:phone', async (req, res) => {
    try {
        const result = await pool.query(
            `SELECT q.id, q.token_number, q.slot_time, q.status, q.created_at,
                    h.name AS hospital_name, d.name AS doctor_name
             FROM queue_entries q
             JOIN hospitals h ON q.hospital_id = h.id
             JOIN doctors d ON q.doctor_id = d.id
             WHERE q.patient_phone = $1
             ORDER BY q.created_at DESC
             LIMIT 30`,
            [req.params.phone]
        );
        res.json(result.rows);
    } catch (err) {
        console.error(err);
        res.status(500).json({ error: 'History fetch nahi ho paayi.' });
    }
});

module.exports = router;
