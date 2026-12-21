export type DashboardData = {
  today: {
    calories: number;
    protein: number;
    carbs: number;
    fats: number;
    waterMl: number;
    workouts: number;
  };

  latestWeight: number | null;

  recentWorkouts: {
    id: number;
    name: string;
    type: string;
    duration: number;
    performedAt: string | null;
  }[];

  activeGoals: {
    id: number;
    goalType: string;
    targetValue: number;
    startDate: string;
    endDate: string | null;
  }[];
};

export type DashboardResponse = {
  success: boolean;
  data: DashboardData;
};