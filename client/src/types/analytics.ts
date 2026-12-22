export type AnalyticsData = {
  days: number;

  weight: {
    date: string;
    weight: number;
  }[];

  water: {
    date: string;
    waterMl: number;
  }[];

  nutrition: {
    date: string;
    calories: number;
    protein: number;
    carbs: number;
    fats: number;
  }[];

  workouts: {
    date: string;
    workoutCount: number;
    totalDuration: number;
  }[];
};

export type AnalyticsResponse = {
  success: boolean;
  data: AnalyticsData;
};
