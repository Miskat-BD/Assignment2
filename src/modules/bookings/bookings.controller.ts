import type { Request, Response } from "express";
import { sendResponse } from "../../utils/ResponseApi";
import { bookingService } from "./bookings.service";
import type { IUser } from "../auth/auth.interface";
import type { JwtPayload } from "jsonwebtoken";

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

const getBookingById = async (req: Request, res: Response) => {
    try {
        const result = await bookingService.getBookingByIdFromDB(req.user as JwtPayload)
        sendResponse(res, {
            statusCode: 200,
            success: true,
            message: "Bookings retrieved successfully",
            data: result
        })
    } catch (error: any) {
        sendResponse(res, {
            statusCode: error.statusCode,
            success: false,
            message: error.message,
            error: error
        })
    }
}

const cancelBookingById = async (req: Request, res: Response) => {
    const id = Number(req.params.id)
    try {
        const result = await bookingService.cancelBookingByIdFromDB(req.user as JwtPayload, id)
        sendResponse(res, {
            statusCode: 200,
            success: true,
            message: "Booking cancelled successfully",
            data: result
        })
    } catch (error: any) {
        sendResponse(res, {
            statusCode: error.statusCode,
            success: false,
            message: error.message,
            error: error
        })
    }
}

export const bookingController = {
    bookingEvent,
    getBookingById,
    cancelBookingById
}