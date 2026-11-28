import { Pool } from "pg";
import type { IUser } from "./auth.interface";
import bcrypt from "bcrypt"
import { pool } from "../../db/db";
import jwt from "jsonwebtoken";
import config from "../../config/env";
import { ApiError } from "../../utils/ApiError";
import { writer } from "node:repl";

const registerUserIntoDB = async (payload: IUser) => {
    try {
        const { name, email, password, role } = payload
        if (role && !['organizer', 'attendee'].includes(role)) {
            throw new Error("Only attendee and organizer are accepted.")
        }
        const hashPassword = await bcrypt.hash(password, 10)
        const result = await pool.query(`
        INSERT INTO users (name, email, password, role) 
        VALUES ($1, $2, $3, COALESCE($4, 'attendee'))
        RETURNING *
        `, [name, email, hashPassword, role])
        delete result.rows[0].password
        return result
    } catch (error: any) {
        if (error.code === "23505") {
            throw new ApiError(409, "Email already registered!")
        }
        throw error
    }
}

const loginUserFromBD = async (payload: IUser) => {
    const { email, password } = payload
    const user = await pool.query(`
        SELECT * FROM users WHERE  email=$1
        `, [email])
    if (user.rowCount === 0) {
        throw new Error("Invalid Credential!")
    }
    const matchedPassword = await bcrypt.compare(password, user.rows[0].password)
    if (!matchedPassword) {
        // throw new Error("Password not matched!")
        throw new ApiError(401, "Password not matched!")
    }

    const jwtPayload = {
        id: user.rows[0].id,
        name: user.rows[0].name,
        email: user.rows[0].email,
        role: user.rows[0].role
    }

    const accessToken = jwt.sign(jwtPayload, config.jwtToken, { expiresIn: "10d" })
    delete user.rows[0].password
    return { accessToken, user: user.rows[0] }
}

export const authService = {
    registerUserIntoDB,
    loginUserFromBD
}