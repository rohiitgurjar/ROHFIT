import { Request, Response } from "express";
import { AppError } from "../utils/AppError";
import { healthDateSchema } from "../schemas/healthTrackingSchema";
import { saveRecord, listRecords, removeRecord, saveGoal, listGoals, removeGoal, type RecordKind } from "../repositories/healthTrackingRepository";

function userId(req: Request) {
    const id = Number(req.user?.userId);
    if (!Number.isSafeInteger(id) || id <= 0) throw new AppError("Invalid authenticated user", 401);
    return id;
}

function recordId(req: Request) {
    const id = Number(req.params.id);
    if (!Number.isSafeInteger(id) || id <= 0) throw new AppError("Invalid record ID", 400);
    return id;
}

type RecordRow = { id: string | number; value: string | number; recorded_at: Date };
function toRecord(kind: RecordKind, row: RecordRow) {
    return {
        id: Number(row.id), recordedAt: row.recorded_at,
        ...(kind === "water" ? { amountMl: Number(row.value) } : { weight: Number(row.value) })
    };
}

export const getRecords = (kind: RecordKind) => async (req: Request, res: Response) => {
    const parsed = healthDateSchema.safeParse(req.query.date);
    if (!parsed.success) throw new AppError("Use a valid YYYY-MM-DD date", 400);
    const rows = await listRecords(kind, userId(req), parsed.data);
    res.json({ success: true, data: rows.map(row => toRecord(kind, row)) });
};

export const writeRecord = (kind: RecordKind, update = false) => async (req: Request, res: Response) => {
    const value = kind === "water" ? req.body.amountMl : req.body.weight;
    const row = await saveRecord(kind, userId(req), value, req.body.recordedAt, update ? recordId(req) : undefined);
    if (!row) throw new AppError("Record not found", 404);
    res.status(update ? 200 : 201).json({ success: true, data: toRecord(kind, row) });
};

export const deleteRecord = (kind: RecordKind) => async (req: Request, res: Response) => {
    if (!await removeRecord(kind, userId(req), recordId(req))) throw new AppError("Record not found", 404);
    res.json({ success: true, message: "Record deleted" });
};

type GoalRow = { id: number | string; goal_type: string; target_value: string | number; start_date: string; end_date: string | null; created_at: Date; progress?: number | string | null; today?: string };
function toGoal(row: GoalRow) {
    const targetValue = Number(row.target_value);
    const progress = row.progress == null ? null : Number(row.progress);
    const status = !row.today ? null
        : row.start_date > row.today ? "upcoming"
        : progress === null ? "untracked"
        : progress >= targetValue ? "completed"
        : row.end_date && row.end_date < row.today ? "ended"
        : "active";
    return {
        id: Number(row.id), goalType: row.goal_type, targetValue, startDate: row.start_date,
        endDate: row.end_date, createdAt: row.created_at, progress, status
    };
}

export async function getGoals(req: Request, res: Response) {
    const rows = await listGoals(userId(req));
    res.json({ success: true, data: rows.map(toGoal) });
}

export const writeGoal = (update = false) => async (req: Request, res: Response) => {
    const row = await saveGoal(userId(req), req.body, update ? recordId(req) : undefined);
    if (!row) throw new AppError("Goal not found", 404);
    res.status(update ? 200 : 201).json({ success: true, data: toGoal(row) });
};

export async function deleteGoal(req: Request, res: Response) {
    if (!await removeGoal(userId(req), recordId(req))) throw new AppError("Goal not found", 404);
    res.json({ success: true, message: "Goal deleted" });
}
