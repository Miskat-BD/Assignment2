import type { Response } from "express";

type IResponse<T> = {
    statusCode: number,
    success: boolean,
    message: string,
    data?: T,
    error?: any
}

export const sendResponse = <T>(res: Response, data: IResponse<T>) => {
    res.status(data.statusCode).json({
        success: data.success,
        message: data.message,
        data: data.data,
        error: data.error
    })
}