const express = require('express');
const router = express.Router();
const pool = require('../config/db');
const authMiddleware = require('../config/authMiddleware');

router.use(authMiddleware);

// GET /api/departments - Is hospital ke departments list karo
router.get('/', async (req, res) => {
    try {
        const result = await pool.query(
            `SELECT * FROM departments WHERE hospital_id = $1 ORDER BY name`,
            [req.hospitalId]
        );
        res.json(result.rows);
    } catch (err) {
        console.error(err);
        res.status(500).json({ error: 'Departments fetch nahi ho paaye.' });
    }
});

// POST /api/departments - Naya department add karo
router.post('/', async (req, res) => {
    const { name } = req.body;
    if (!name) return res.status(400).json({ error: 'Department ka naam zaroori hai.' });

    try {
        const result = await pool.query(
            `INSERT INTO departments (hospital_id, name) VALUES ($1, $2) RETURNING *`,
            [req.hospitalId, name]
        );
        res.status(201).json(result.rows[0]);
    } catch (err) {
        console.error(err);
        res.status(500).json({ error: 'Department add nahi ho paaya.' });
    }
});

module.exports = router;
