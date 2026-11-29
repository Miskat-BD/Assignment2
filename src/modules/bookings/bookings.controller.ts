import type { Request, Response } from "express";
import { sendResponse } from "../../utils/ResponseApi";
import { bookingService } from "./bookings.service";
import type { IUser } from "../auth/auth.interface";

const bookingEvent = async (req: Request, res: Response) => {
    try {
        const result = await bookingService.bookingEventIntoDB(req.body, req.user as IUser)
        sendResponse(res, {
            statusCode: 201,
            success: true,
            message: "Tickets booked successfully",
            data: result.rows[0]
        })
    } catch (error: any) {
        sendResponse(res, {
            statusCode: error.statusCode || 500,
            success: false,
            message: error.message,
            error: error
        })
    }
}

export const bookingController = {
    bookingEvent
}