import { Router } from "express";
import app from "../../app";
import { authHandler } from "./auth.controller";
import { auth } from "../../middleware/auth";
import { USER_ROLE, type Role } from "../../types/userRole";

const router = Router()

router.post("/signup", authHandler.registerUser)
router.post("/login", authHandler.loginUser)

export const authroute = router;