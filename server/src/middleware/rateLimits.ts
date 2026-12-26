import { rateLimit } from "express-rate-limit";

const common = {
    standardHeaders: "draft-7",
    legacyHeaders: false,
    message: { success: false, message: "Too many requests. Please try again later." }
} as const;

// The built-in IP key generator includes IPv6 subnet grouping.
export const apiLimiter = rateLimit({ ...common, windowMs: 60_000, limit: 600 });
export const loginLimiter = rateLimit({
    ...common, windowMs: 15 * 60_000, limit: 12, skipSuccessfulRequests: true,
    message: { success: false, message: "Too many login attempts. Please try again in a few minutes." }
});
export const registerLimiter = rateLimit({
    ...common, windowMs: 15 * 60_000, limit: 10,
    message: { success: false, message: "Too many registration attempts. Please try again later." }
});
