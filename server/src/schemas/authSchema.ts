import { z } from "zod";

export const registerSchema = z.object({
    name: z
        .string()
        .trim()
        .min(3,"Name must contain at least 3 characters")
        .max(100,"Name cannot exceed 100 characters"),

    email: z
        .string()
        .trim()
        .email("Please enter a valid email address")
        .max(255, "Email cannot exceed 255 characters"),

    password: z
        .string()
        .min(8,"Password must contain at least 8 characters")
        .refine(value => Buffer.byteLength(value, "utf8") <= 72, "Password must be at most 72 UTF-8 bytes")
});


export const loginSchema = z.object({
    email: z
        .string()
        .trim()
        .email("Please enter a valid email address")
        .max(255, "Email cannot exceed 255 characters"),

    password: z
        .string()
        .min(1, "Password is required")
        .refine(value => Buffer.byteLength(value, "utf8") <= 72, "Password must be at most 72 UTF-8 bytes")
});
