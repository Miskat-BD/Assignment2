import type { JwtPayload } from "jsonwebtoken";
import { pool } from "../../db/db";
import type { IEvent } from "./events.interface";

const createEventIntoDB = async (payload: IEvent, user: JwtPayload) => {
    const { title, description, category, date, location, total_seats, price } = payload
    // console.log(payload)
    const result = await pool.query(`
        INSERT INTO events (title, available_seats, total_seats, description, category, date, location, price,organizer_id)
        VALUES($1, $2, $2, $3, $4, $5, $6, $7, $8) RETURNING * 
        `, [title, total_seats, description, category, date, location, price, user.id])
    return result;
}

const getAllEventsFromDB = async (search: string) => {
    const result = await pool.query(`
        SELECT * FROM events
        WHERE (
            $1::text IS NULL
            OR title ILIKE '%' || $1 || '%'
            OR description ILIKE '%' || $1 || '%'
        )
        ORDER BY created_at DESC;
        `, [search?.trim() || null])
    return result;
}

export const eventService = {
    createEventIntoDB,
    getAllEventsFromDB
}