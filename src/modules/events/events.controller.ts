import { sendResponse } from "../../utils/ResponseApi";
import { eventService } from "./events.service";
import type { Request, Response } from "express";

const createEvent = async (req: Request, res: Response) => {
    try {
        const result = await eventService.createEventIntoDB(req.body)
        sendResponse(res, {
            statusCode: 201,
            success: true,
            message: "Event created successfully",
            data: result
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