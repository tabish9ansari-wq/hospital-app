const express = require('express');
const router = express.Router();
const pool = require('../config/db');
const authMiddleware = require('../config/authMiddleware');

// Saare routes yahan login required hain
router.use(authMiddleware);

// GET /api/doctors - Is hospital ke saare doctors list karo
router.get('/', async (req, res) => {
    try {
        const result = await pool.query(
            `SELECT d.id, d.name, d.is_active, d.department_id, dep.name AS department_name
             FROM doctors d
             LEFT JOIN departments dep ON d.department_id = dep.id
             WHERE d.hospital_id = $1
             ORDER BY d.name`,
            [req.hospitalId]
        );
        res.json(result.rows);
    } catch (err) {
        console.error(err);
        res.status(500).json({ error: 'Doctors fetch nahi ho paaye.' });
    }
});

// POST /api/doctors - Naya doctor add karo
router.post('/', async (req, res) => {
    const { name, department_id } = req.body;
    if (!name) return res.status(400).json({ error: 'Doctor ka naam zaroori hai.' });

    try {
        const result = await pool.query(
            `INSERT INTO doctors (hospital_id, name, department_id) VALUES ($1, $2, $3) RETURNING *`,
            [req.hospitalId, name, department_id || null]
        );
        res.status(201).json(result.rows[0]);
    } catch (err) {
        console.error(err);
        res.status(500).json({ error: 'Doctor add nahi ho paaya.' });
    }
});

// PATCH /api/doctors/:id/toggle-active - Doctor ko active/inactive karo (aaj available hai ya nahi)
router.patch('/:id/toggle-active', async (req, res) => {
    try {
        const result = await pool.query(
            `UPDATE doctors SET is_active = NOT is_active
             WHERE id = $1 AND hospital_id = $2 RETURNING *`,
            [req.params.id, req.hospitalId]
        );
        if (result.rows.length === 0) return res.status(404).json({ error: 'Doctor nahi mila.' });
        res.json(result.rows[0]);
    } catch (err) {
        console.error(err);
        res.status(500).json({ error: 'Status update nahi ho paaya.' });
    }
});

// PATCH /api/doctors/:id/schedule - Doctor ka working time set karo (appointment slots ke liye)
router.patch('/:id/schedule', async (req, res) => {
    const { work_start, work_end, slot_duration_minutes } = req.body;
    if (!work_start || !work_end || !slot_duration_minutes) {
        return res.status(400).json({ error: 'Start time, end time, aur slot duration zaroori hain.' });
    }
    try {
        const result = await pool.query(
            `UPDATE doctors SET work_start = $1, work_end = $2, slot_duration_minutes = $3
             WHERE id = $4 AND hospital_id = $5 RETURNING *`,
            [work_start, work_end, slot_duration_minutes, req.params.id, req.hospitalId]
        );
        if (result.rows.length === 0) return res.status(404).json({ error: 'Doctor nahi mila.' });
        res.json(result.rows[0]);
    } catch (err) {
        console.error(err);
        res.status(500).json({ error: 'Schedule update nahi ho paaya.' });
    }
});

// GET /api/doctors/public/:hospitalId - Patients ke liye (login ke bina) doctor list
// Note: ye route authMiddleware se pehle define nahi hai isliye alag file mein handle karenge (public.js)

module.exports = router;
