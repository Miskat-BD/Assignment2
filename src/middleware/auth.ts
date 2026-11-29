import type { NextFunction, Request, Response } from "express";
import jwt, { type JwtPayload } from "jsonwebtoken";
import config from "../config/env";
import { pool } from "../db/db";
import type { Role } from "../types/userRole";
import { sendResponse } from "../utils/ResponseApi";

export const auth = (role: Role | Role[]) => {
    return async (req: Request, res: Response, next: NextFunction) => {
        try {
            const token = req.headers.authorization
            if (!token) {
                return sendResponse(res, {
                    statusCode: 401,
                    success: false,
                    message: "Invalid Token"
                })
            }
            const decode = jwt.verify(token as string, config.jwtToken) as JwtPayload
            // console.log(decode)

            const user = await pool.query(`
            SELECT * FROM users WHERE email=$1
            `, [decode.email])
            // console.log(user.rows[0], "role:" ,role)

            if (user.rowCount === 0) {
                return sendResponse(res, {
                    statusCode: 404,
                    success: false,
                    message: "User not Found!"
                })
            }
            const allowedRole = Array.isArray(role) ? role : [role];

            if (!allowedRole.includes(decode.role)) {
                return sendResponse(res, {
                    statusCode: 403,
                    success: false,
                    message: "Caller is not an organizer"
                })
            }
            req.user = decode
            // console.log(req)

            next();
        } catch (error: any) {
            next(error);
        }
    }
}