import { Pool } from "pg";
import config from "../config/env";

export const pool = new Pool({
    connectionString: config.connectionString
})

export const initDB = async () => {
    try {
        await pool.query(`
            CREATE TABLE IF NOT EXISTS users(
            id SERIAL PRIMARY KEY,
            name VARCHAR(255) NOT NULL,
            email VARCHAR(255) UNIQUE NOT NULL,
            password VARCHAR(255) NOT NULL,
            role VARCHAR(20) DEFAULT 'attendee' NOT NULL CHECK (role IN ('attendee' , 'organizer')),
            created_at TIMESTAMP DEFAULT NOW(),
            updated_at TIMESTAMP DEFAULT NOW()
            )
            `)
        await pool.query(`
            CREATE TABLE IF NOT EXISTS events (
            id SERIAL PRIMARY KEY,
            title VARCHAR(255) NOT NULL,
            description VARCHAR(255) NOT NULL,
            category VARCHAR(60) NOT NULL,
            date DATE NOT NULL,
            location VARCHAR(255) NOT NULL,
            total_seats INT NOT NULL CHECK(total_seats >= 0),
            available_seats INT NOT NULL CHECK (total_seats >= available_seats AND available_seats >= 0),
            price NUMERIC(10,2) NOT NULL CHECK (price >= 0),
            organizer_id INT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
            created_at TIMESTAMP DEFAULT NOW(),
            updated_at TIMESTAMP DEFAULT NOW()
            )
            `)
        console.log("Database Connected Successfully")
    } catch (error: any) {
        console.log(error)
    }
}