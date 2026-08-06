const jwt = require('jsonwebtoken');
require('dotenv').config();

// Ye middleware har protected route pe check karega ki hospital logged in hai ya nahi
// Token se hospital_id nikaal ke req.hospitalId mein daal deta hai
function authMiddleware(req, res, next) {
    const authHeader = req.headers.authorization;

    if (!authHeader || !authHeader.startsWith('Bearer ')) {
        return res.status(401).json({ error: 'Login required. Token missing.' });
    }

    const token = authHeader.split(' ')[1];

    try {
        const decoded = jwt.verify(token, process.env.JWT_SECRET);
        req.hospitalId = decoded.hospitalId;
        next();
    } catch (err) {
        return res.status(401).json({ error: 'Invalid or expired token. Please login again.' });
    }
}

module.exports = authMiddleware;
