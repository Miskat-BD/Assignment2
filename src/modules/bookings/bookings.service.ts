import { pool } from "../../db/db";
import type { IUser } from "../auth/auth.interface";
import type { IBooking } from "./bookings.interface";

const bookingEventIntoDB = async (payload: IBooking, user : IUser) => {
    const { event_id, tickets_booked } = payload
    const event = await pool.query(`
        SELECT price, organizer_id ,available_seats FROM events WHERE id=$1
        `, [event_id])
    console.log(event)
}

export const bookingService = {
    bookingEventIntoDB
}