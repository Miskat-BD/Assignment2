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
        await client.query("BEGIN")
        const { title, description, category, date, location, total_seats, price } = payload;
        const allowedFields = ["title", "description", "category", "date", "location", "total_seats", "price"]
        const invalidField = Object.keys(payload).filter((field) => !allowedFields.includes(field))
        if (invalidField.length > 0) {
            throw new ApiError(400, "Invalid update fields!")
        }

        if (!Number.isInteger(id) || id <= 0) {
            throw new ApiError(400, "Invalid id!")
        }
        if (Object.keys(payload).length === 0) {
            throw new ApiError(400, "Empty body!")
        }
        const event = await client.query(`
        SELECT * FROM events WHERE id=$1 FOR UPDATE
        `, [id])
        if (event.rowCount === 0) {
            throw new ApiError(404, "Event not found!")
        }

        if (event.rows[0].organizer_id !== user.id) {
            throw new ApiError(403, "Not the owner!")
        }
        if (total_seats !== undefined && (!Number.isInteger(total_seats) || total_seats <= 0)) {
            throw new ApiError(400, "Total seats must be a positive integer!")
        }
        if (price !== undefined && (!Number.isFinite(price) || price < 0)) {
            throw new ApiError(400, "price must be a number greater than or equal to 0")
        }

        const bookingSeat = await client.query(`
            SELECT * FROM bookings WHERE event_id=$1
            `, [event.rows[0].id])

        const total_booked_seats = bookingSeat.rows
            .filter((item) => item.status === "confirmed")
            .reduce((sum, item) => sum + item.tickets_booked, 0)
        // console.log(total_booked_seats)
        if (total_seats !== undefined) {
            if (total_seats < total_booked_seats) {
                throw new ApiError(400, "Total seats cannot be less than sold tickets!")
            }
            await client.query(`
                UPDATE events 
                SET 
                total_seats = COALESCE($1, total_seats),
                available_seats=$2
                WHERE id=$3 
                `, [total_seats, total_seats - total_booked_seats, id])
        }

        const updatedEvent = await client.query(`
            UPDATE events 
            SET 
            title = COALESCE($1, title),
            description = COALESCE($2, description),
            category = COALESCE($3, category),
            date = COALESCE($4, date),
            location = COALESCE($5, location),
            price = COALESCE($6, price),
            updated_at = NOW()
            WHERE id=$7 RETURNING *
            `, [title ?? null, description ?? null, category ?? null, date ?? null, location ?? null, price ?? null, id])

        await client.query("COMMIT")
        return updatedEvent.rows[0]

    } catch (error: any) {
        await client.query("ROLLBACK")
        throw error;
    } finally {
        client.release()
    }
}

const deleteEventByIdFromDB = async (id: number, user: JwtPayload) => {
    const client = await pool.connect()
    try {
        await client.query("BEGIN")
        if (!Number.isInteger(id) || id <= 0) {
            throw new ApiError(400, "Invalid id!")
        }
        const event = await client.query(`
            SELECT * FROM events WHERE id=$1 FOR UPDATE
            `, [id])

        if (event.rowCount === 0) {
            throw new ApiError(404, "Events not found!")
        }
        if (event.rows[0].organizer_id !== user.id) {
            throw new ApiError(403, "Not the owner!")
        }
        const booking = await client.query(`
            SELECT id, status FROM bookings 
            WHERE event_id=$1 AND status='confirmed'
            `, [id])

        if (booking.rowCount && booking.rowCount > 0) {
            throw new ApiError(400, "Event has confirmed bookings!")
        }

        const deleteEvent = await client.query(`
            DELETE FROM events WHERE id=$1
            `, [id])

        await client.query("COMMIT")
        return

    } catch (error: any) {
        await client.query("ROLLBACK")
        throw error
    } finally {
        client.release()
    }
}

export const eventService = {
    createEventIntoDB,
    getAllEventsFromDB,
    getEventByIdFromDB,
    updateEventByIdIntoDB,
    deleteEventByIdFromDB
}