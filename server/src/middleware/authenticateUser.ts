
import { Request, Response, NextFunction } from "express";
import jwt from "jsonwebtoken";

// Extend Express Request type
declare global {
    namespace Express {
        interface Request {
            user?: {
                userId: number | string;
            };
        }
    }
}

export const authenticateUser = (
    req: Request,
    res: Response,
    next: NextFunction
) => {
    // 1. Extract Authorization header
    const authHeader = req.headers.authorization;

    if (!authHeader) {
        return res.status(401).json({
            success: false,
            message: "Authorization token is required"
        });
    }

    // 2. Extract Bearer token
    const match = authHeader.match(/^Bearer\s+(\S+)$/i);

    if (!match) {
        return res.status(401).json({
            success: false,
            message: "Invalid authorization format"
        });
    }

    const token = match[1];

    // 3. Get JWT secret
    const jwtSecret = process.env.JWT_SECRET;

    if (!jwtSecret) {
        return next(new Error("JWT_SECRET is not configured"));
    }

    try {
        // 4. Verify JWT
        const decoded = jwt.verify(token, jwtSecret, {
            algorithms: ["HS256"]
        });

        // 5. Validate payload
        if (
            typeof decoded !== "object" ||
            decoded === null ||
            (typeof decoded.userId !== "number" &&
             typeof decoded.userId !== "string")
        ) {
            return res.status(401).json({
                success: false,
                message: "Invalid token payload"
            });
        }

        // 6. Attach authenticated user to request
        req.user = {
            userId: decoded.userId
        };

        // 7. Continue to controller
        next();

    } catch {
        return res.status(401).json({
            success: false,
            message: "Invalid or expired token"
        });
    }
};
