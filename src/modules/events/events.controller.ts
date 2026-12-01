import type { JwtPayload } from "jsonwebtoken";
import { sendResponse } from "../../utils/ResponseApi";
import { eventService } from "./events.service";
import type { Request, Response } from "express";
import type { IUser } from "../auth/auth.interface";
import { ApiError } from "../../utils/ApiError";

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

const getAllEvents = async (req: Request, res: Response) => {
    const { search } = req.query
    try {
        const result = await eventService.getAllEventsFromDB(search as string);
        sendResponse(res, {
            statusCode: 200,
            success: true,
            message: "Events retrieved successfully",
            data: result.rows
        })
    } catch (error: any) {
        sendResponse(res, {
            statusCode: error.statusCode || 500, success: false, message: error.message, error: error
        })
    }
}

const getEventById = async (req: Request, res: Response) => {
    try {
        const id = Number(req.params.id)
        const result = await eventService.getEventByIdFromDB(id as number)
        // console.log(result)
        sendResponse(res, {
            statusCode: 200,
            success: true,
            message: "Event retrieved successfully",
            data: result
        })
    } catch (error: any) {
        sendResponse(res, {
            statusCode: error.statusCode || 500, success: false, message: error.message, error: error
        })
    }
}

const updateEventById = async (req: Request, res: Response) => {
    try {
        const id = Number(req.params.id)
        if (req.body == undefined) {
            throw new ApiError(400, "Empty body!")
        }
        const result = await eventService.updateEventByIdIntoDB(req.body, req.user as IUser, id as number)
        sendResponse(res, {
            statusCode: 200,
            success: true,
            message: "Event updated successfully",
            data: result
        })
    } catch (error: any) {
        sendResponse(res, {
            statusCode: error.statusCode || 500, success: false, message: error.message, error: error
        })
    }
}

const deleteEventById = async (req: Request, res: Response) => {
    try {
        const id = Number(req.params.id)
        const result = await eventService.deleteEventByIdFromDB(id, req.user as JwtPayload)
        sendResponse(res, {
            statusCode: 200,
            success: true,
            message: "Event deleted successfully",
            data: null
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

export const eventsController = {
    createEvent,
    getAllEvents,
    getEventById,
    updateEventById,
    deleteEventById
}