import type { Request, Response, NextFunction } from "express";
import { AppError } from "../utils/AppError";

export const errorHandler = (
    err: Error & { code?: string; type?: string },
    _req: Request,
    res: Response,
    next: NextFunction
) => {
    if (res.headersSent) return next(err);
    if (err instanceof AppError) {
        return res.status(err.statusCode).json({ success: false, message: err.message });
    }
    if (err.code === "23505") {
        return res.status(409).json({ success: false, message: "Duplicate entry. Reload and try again." });
    }
    if (["23503", "23514", "22003", "22P02"].includes(err.code ?? "") ||
        err.type === "entity.parse.failed") {
        return res.status(400).json({ success: false, message: "Invalid input or reference." });
    }
    console.error(err.message);
    return res.status(500).json({ success: false, message: "Internal server error" });
};
