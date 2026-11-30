import type { JwtPayload } from "jsonwebtoken";
import { pool } from "../../db/db";
import type { IEvent } from "./events.interface";
import { ApiError } from "../../utils/ApiError";
import type { IUser } from "../auth/auth.interface";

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

const getEventByIdFromDB = async (id: number) => {
    if (id <= 0 || !Number.isInteger(id)) {
        throw new ApiError(400, "Invalid Id")
    }
    const event = await pool.query(`
        SELECT * FROM events WHERE id=$1
        `, [id])
    if (event.rowCount === 0) {
        throw new ApiError(404, "Event Not Found")
    }
    const user = await pool.query(`
            SELECT id,name,email FROM users WHERE id=$1
            `, [event.rows[0].organizer_id])
    if (user.rowCount === 0) {
        throw new ApiError(404, "Organizer Not Found")
    }

    const eventData = {
        ...event.rows[0],
        organizer: user.rows[0]
    }
    return eventData
}

const updateEventByIdIntoDB = async (payload: Partial<IEvent>, user: Partial<IUser>, id: number) => {
    const client = await pool.connect()
    try {
        client.query("BEGIN")
        if (Object.keys(payload).length === 0) {
            throw new ApiError(400, "Empty body!")
        }
        const event = await pool.query(`
        SELECT * FROM events WHERE id=$1 FOR UPDATE
        `, [id])
        if (event.rowCount === 0) {
            throw new ApiError(404, "Event not found!")
        }

        if (event.rows[0].organizer_id !== user.id) {
            throw new ApiError(403, "Not the owner!")
        }
    } catch (error: any) {
        client.query("ROLLBACK")
    } finally {
        client.release()
    }
}

export const eventService = {
    createEventIntoDB,
    getAllEventsFromDB,
    getEventByIdFromDB,
    updateEventByIdIntoDB
}