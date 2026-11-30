import type { JwtPayload } from "jsonwebtoken";
import { pool } from "../../db/db";
import { ApiError } from "../../utils/ApiError";
import type { IUser } from "../auth/auth.interface";
import type { IBooking } from "./bookings.interface";

const bookingEventIntoDB = async (payload: IBooking, user: IUser) => {
    const client = await pool.connect()
    try {
        await client.query("BEGIN")

        const { event_id, tickets_booked } = payload
        const event = await client.query(`
        SELECT price, organizer_id ,available_seats, date, (date < CURRENT_DATE) AS is_expired FROM events 
        WHERE id=$1 FOR UPDATE
        `, [event_id])
        if (event.rowCount === 0) {
            throw new ApiError(404, "Event not found!")
        }
        if (event.rows[0].is_expired) {
            throw new ApiError(400, "Event date has already passed")
        }
        if (!Number.isInteger(tickets_booked) || tickets_booked <= 0) {
            throw new ApiError(400, "Invalid Ticket Quantiy!")
        }
        if (event.rows[0].organizer_id === user.id) {
            throw new ApiError(403, "organizers cannot book their own events")
        }
        if (event.rows[0].available_seats < tickets_booked) {
            throw new ApiError(400, "Sold Out / Insufficient seats")
        }
        await client.query(`
        UPDATE events
        SET available_seats = available_seats - $1
        WHERE id=$2
    `, [tickets_booked, event_id])

        const result = await client.query(`
        INSERT INTO bookings (event_id, attendee_id, tickets_booked, total_price)
        VALUES($1, $2, $3, $4) RETURNING *
        `, [event_id, user.id, tickets_booked, event.rows[0].price * tickets_booked])

        await client.query("COMMIT")

        return result;
    } catch (error: any) {
        await client.query("ROLLBACK")
        throw error
    } finally {
        client.release()
    }
}

const getBookingByIdFromDB = async (user: JwtPayload) => {
    const result = await pool.query(`
        SELECT
            bookings.id,

            json_build_object(
            'id', events.id,
            'title', events.title,
            'price', events.price,
            'date', events.date,
            'location', events.location
            ) AS event,
            bookings.tickets_booked,
            bookings.total_price,
            bookings.status,
            bookings.created_at
            FROM bookings
            JOIN events
            ON bookings.event_id = events.id
            WHERE bookings.attendee_id = $1
            ORDER BY bookings.created_at DESC
        `, [user.id])

    return result.rows
}

const cancelBookingByIdFromDB = async (user: JwtPayload, id: number) => {
    const client = await pool.connect()
    try {
        await client.query("BEGIN")
        const booking = await client.query(`
        SELECT * FROM bookings WHERE id=$1 FOR UPDATE
        `, [id])

        if (booking.rowCount === 0) {
            throw new ApiError(404, "Booking not found!")
        }
        if (user.id !== booking.rows[0].attendee_id) {
            throw new ApiError(403, "Booking belongs to another user")
        }
        if (booking.rows[0].status === "cancelled") {
            throw new ApiError(409, "Booking already cancelled")
        }

        const event = await client.query(`
        SELECT available_seats, date , (date < CURRENT_DATE) AS is_expired 
        FROM events WHERE id= $1 FOR UPDATE
        `, [booking.rows[0].event_id])

        if (event.rowCount === 0) {
            throw new ApiError(404, "Event not found!")
        }

        if (event.rows[0].is_expired) {
            throw new ApiError(400, 'Event already passed')
        }

        const updateBookingStatus = await client.query(`
        UPDATE bookings SET status='cancelled' WHERE id=$1 RETURNING *
        `, [booking.rows[0].id])
        const updateEventSeat = await client.query(`
        UPDATE events SET available_seats=$1 WHERE id=$2 
        `, [event.rows[0].available_seats + booking.rows[0].tickets_booked, booking.rows[0].event_id])

        await client.query("COMMIT")
        return updateBookingStatus.rows[0]
    } catch (error: any) {
        await client.query("ROLLBACK")
        throw error
    } finally {
        client.release()
    }
}

export const bookingService = {
    bookingEventIntoDB,
    getBookingByIdFromDB,
    cancelBookingByIdFromDB
}