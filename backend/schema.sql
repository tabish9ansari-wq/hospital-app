-- Hospital Queue Management System - Database Schema
-- Multi-tenant design: hospital_id column har table me isolation ke liye

CREATE TABLE IF NOT EXISTS hospitals (
    id SERIAL PRIMARY KEY,
    name VARCHAR(255) NOT NULL,
    address TEXT,
    phone VARCHAR(20),
    email VARCHAR(255) UNIQUE NOT NULL,
    password_hash VARCHAR(255) NOT NULL,
    subscription_status VARCHAR(20) DEFAULT 'trial', -- trial, active, expired
    created_at TIMESTAMP DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS departments (
    id SERIAL PRIMARY KEY,
    hospital_id INTEGER NOT NULL REFERENCES hospitals(id) ON DELETE CASCADE,
    name VARCHAR(255) NOT NULL, -- e.g. "General OPD", "Cardiology"
    created_at TIMESTAMP DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS doctors (
    id SERIAL PRIMARY KEY,
    hospital_id INTEGER NOT NULL REFERENCES hospitals(id) ON DELETE CASCADE,
    department_id INTEGER REFERENCES departments(id) ON DELETE SET NULL,
    name VARCHAR(255) NOT NULL,
    is_active BOOLEAN DEFAULT true, -- doctor available today?
    work_start TIME DEFAULT '09:00', -- appointment slots kab se shuru hon
    work_end TIME DEFAULT '17:00',   -- appointment slots kab tak
    slot_duration_minutes INTEGER DEFAULT 15, -- har slot kitne minute ka
    created_at TIMESTAMP DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS queue_entries (
    id SERIAL PRIMARY KEY,
    hospital_id INTEGER NOT NULL REFERENCES hospitals(id) ON DELETE CASCADE,
    doctor_id INTEGER NOT NULL REFERENCES doctors(id) ON DELETE CASCADE,
    patient_name VARCHAR(255) NOT NULL,
    patient_phone VARCHAR(20) NOT NULL,
    token_number INTEGER NOT NULL, -- daily token number, resets each day
    slot_time TIME, -- fixed appointment time jo patient ne choose kiya
    status VARCHAR(20) DEFAULT 'waiting', -- waiting, called, completed, cancelled
    created_at TIMESTAMP DEFAULT NOW(),
    called_at TIMESTAMP,
    completed_at TIMESTAMP
);

-- Fast lookups: aaj ka queue for a doctor, patient apna status check kare
CREATE INDEX IF NOT EXISTS idx_queue_hospital_doctor_date
    ON queue_entries (hospital_id, doctor_id, created_at);
CREATE INDEX IF NOT EXISTS idx_queue_phone
    ON queue_entries (patient_phone, created_at);
