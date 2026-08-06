const express = require('express');
const router = express.Router();
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const pool = require('../config/db');
require('dotenv').config();

// POST /api/auth/register - Naya hospital register karo
router.post('/register', async (req, res) => {
    const { name, address, phone, email, password } = req.body;

    if (!name || !email || !password) {
        return res.status(400).json({ error: 'Name, email aur password zaroori hain.' });
    }

    try {
        const existing = await pool.query('SELECT id FROM hospitals WHERE email = $1', [email]);
        if (existing.rows.length > 0) {
            return res.status(400).json({ error: 'Is email se hospital pehle se registered hai.' });
        }

        const passwordHash = await bcrypt.hash(password, 10);

        const result = await pool.query(
            `INSERT INTO hospitals (name, address, phone, email, password_hash)
             VALUES ($1, $2, $3, $4, $5) RETURNING id, name, email`,
            [name, address, phone, email, passwordHash]
        );

        const hospital = result.rows[0];
        const token = jwt.sign({ hospitalId: hospital.id }, process.env.JWT_SECRET, { expiresIn: '30d' });

        res.status(201).json({ hospital, token });
    } catch (err) {
        console.error(err);
        res.status(500).json({ error: 'Registration failed. Server error.' });
    }
});

// POST /api/auth/login - Hospital login
router.post('/login', async (req, res) => {
    const { email, password } = req.body;

    if (!email || !password) {
        return res.status(400).json({ error: 'Email aur password zaroori hain.' });
    }

    try {
        const result = await pool.query('SELECT * FROM hospitals WHERE email = $1', [email]);
        if (result.rows.length === 0) {
            return res.status(401).json({ error: 'Galat email ya password.' });
        }

        const hospital = result.rows[0];
        const isMatch = await bcrypt.compare(password, hospital.password_hash);
        if (!isMatch) {
            return res.status(401).json({ error: 'Galat email ya password.' });
        }

        const token = jwt.sign({ hospitalId: hospital.id }, process.env.JWT_SECRET, { expiresIn: '30d' });

        res.json({
            hospital: { id: hospital.id, name: hospital.name, email: hospital.email },
            token
        });
    } catch (err) {
        console.error(err);
        res.status(500).json({ error: 'Login failed. Server error.' });
    }
});

module.exports = router;
