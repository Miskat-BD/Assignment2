import { pool } from "../../db/db";
import { ApiError } from "../../utils/ApiError";
import type { IUser } from "../auth/auth.interface";
import type { IBooking } from "./bookings.interface";

const bookingEventIntoDB = async (payload: IBooking, user: IUser) => {
    const { event_id, tickets_booked } = payload
    const event = await pool.query(`
        SELECT price, organizer_id ,available_seats, date, (date < CURRENT_DATE) AS is_expired FROM events 
        WHERE id=$1
        `, [event_id])
    if (event.rowCount === 0) {
        throw new ApiError(404, "Event not found!")
    }
    if (event.rows[0].is_expired) {
        throw new ApiError(400, "Event date has already passed")
    }
    if (event.rows[0].organizer_id === user.id) {
        throw new ApiError(403, "organizers cannot book their own events")
    }
    if (event.rows[0].available_seats < tickets_booked) {
        throw new ApiError(400, "Sold Out / Insufficient seats")
    }
    if (!Number.isInteger(tickets_booked) || tickets_booked <= 0) {
        throw new ApiError(400, "Invalid Ticket Quantiy!")
    }
    await pool.query(`
        UPDATE events
        SET available_seats = available_seats - $1
        WHERE id=$2
    `, [tickets_booked, event_id])

    const result = await pool.query(`
        INSERT INTO bookings (event_id, attendee_id, tickets_booked, total_price)
        VALUES($1, $2, $3, $4) RETURNING *
        `, [event_id, user.id, tickets_booked, event.rows[0].price * tickets_booked])

    return result;
}

export const bookingService = {
    bookingEventIntoDB
}