import type { Request, Response, NextFunction } from "express";
import { findActiveExercises } from "../repositories/exerciseRepository";

export const getExercises = async (
  _req: Request,
  res: Response,
  next: NextFunction
) => {
  try {
    const rows = await findActiveExercises();

    return res.status(200).json({
      success: true,
      data: rows.map((exercise) => ({
        id: Number(exercise.id),
        name: exercise.name,
        muscleGroup: exercise.muscle_group,
        equipment: exercise.equipment,
      })),
    });
  } catch (error) {
    next(error);
  }
};