import type { JwtPayload } from "jsonwebtoken";
import { sendResponse } from "../../utils/ResponseApi";
import { eventService } from "./events.service";
import type { Request, Response } from "express";

const createEvent = async (req: Request, res: Response) => {
    try {
        const result = await eventService.createEventIntoDB(req.body, req.user as JwtPayload)
        sendResponse(res, {
            statusCode: 201,
            success: true,
            message: "Event created successfully",
            data: result.rows[0]
        })
    } catch (error: any) {
        sendResponse(res, {
            statusCode: error.statusCode || 500, success: false, message: error.message, error: error
        })
    }
}

export const eventsController = {
    createEvent
}