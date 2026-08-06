const express = require('express');
const router = express.Router();
const pool = require('../config/db');
const authMiddleware = require('../config/authMiddleware');

router.use(authMiddleware);

// GET /api/queue/doctor/:doctorId - Aaj ki poori queue dikhaao (admin ke liye)
router.get('/doctor/:doctorId', async (req, res) => {
    try {
        const result = await pool.query(
            `SELECT * FROM queue_entries
             WHERE hospital_id = $1 AND doctor_id = $2 AND created_at::date = CURRENT_DATE
             ORDER BY token_number`,
            [req.hospitalId, req.params.doctorId]
        );
        res.json(result.rows);
    } catch (err) {
        console.error(err);
        res.status(500).json({ error: 'Queue fetch nahi ho paayi.' });
    }
});

// PATCH /api/queue/:id/call - Agle patient ko "called" mark karo
router.patch('/:id/call', async (req, res) => {
    try {
        const result = await pool.query(
            `UPDATE queue_entries SET status = 'called', called_at = NOW()
             WHERE id = $1 AND hospital_id = $2 RETURNING *`,
            [req.params.id, req.hospitalId]
        );
        if (result.rows.length === 0) return res.status(404).json({ error: 'Entry nahi mili.' });
        res.json(result.rows[0]);
    } catch (err) {
        console.error(err);
        res.status(500).json({ error: 'Update nahi ho paaya.' });
    }
});

// PATCH /api/queue/:id/complete - Patient ka checkup complete mark karo
router.patch('/:id/complete', async (req, res) => {
    try {
        const result = await pool.query(
            `UPDATE queue_entries SET status = 'completed', completed_at = NOW()
             WHERE id = $1 AND hospital_id = $2 RETURNING *`,
            [req.params.id, req.hospitalId]
        );
        if (result.rows.length === 0) return res.status(404).json({ error: 'Entry nahi mili.' });
        res.json(result.rows[0]);
    } catch (err) {
        console.error(err);
        res.status(500).json({ error: 'Update nahi ho paaya.' });
    }
});

// PATCH /api/queue/:id/cancel - Entry cancel karo (patient nahi aaya)
router.patch('/:id/cancel', async (req, res) => {
    try {
        const result = await pool.query(
            `UPDATE queue_entries SET status = 'cancelled'
             WHERE id = $1 AND hospital_id = $2 RETURNING *`,
            [req.params.id, req.hospitalId]
        );
        if (result.rows.length === 0) return res.status(404).json({ error: 'Entry nahi mili.' });
        res.json(result.rows[0]);
    } catch (err) {
        console.error(err);
        res.status(500).json({ error: 'Update nahi ho paaya.' });
    }
});

module.exports = router;
