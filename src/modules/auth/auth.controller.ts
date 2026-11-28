import type { Request, Response } from "express";
import { authService } from "./auth.service";
import { sendResponse } from "../../utils/ResponseApi";

const registerUser = async (req: Request, res: Response) => {
    try {
        const result = await authService.registerUserIntoDB(req.body)
        sendResponse(res, {
            statusCode: 201, success: true, message: "User registered successfully", data: result.rows[0]
        })
    } catch (error: any) {
        sendResponse(res, {
            statusCode: error.statusCode || 500, success: false, message: error.message, error: error
        })
    }
}

const loginUser = async (req: Request, res: Response) => {
    try {
        const result = await authService.loginUserFromBD(req.body)
       sendResponse(res, {
            statusCode: 200, success: true, message: "Login successfully", data: result
        })
    } catch (error: any) {
        sendResponse(res, {
            statusCode: error.statusCode || 500, success: false, message: error.message, error: error
        })
    }
}

export const authHandler = {
    registerUser,
    loginUser
}