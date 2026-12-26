import { Router } from "express";
import { validate } from "../middleware/validate";
import { loginLimiter, registerLimiter } from "../middleware/rateLimits";
import { registerSchema, loginSchema } from "../schemas/authSchema";
import { registerUser, loginUser } from "../controllers/authController";

const router = Router();
router.post("/register", registerLimiter, validate(registerSchema), registerUser);
router.post("/login", loginLimiter, validate(loginSchema), loginUser);
export default router;
