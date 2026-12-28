export const starPath =
  "M12 2.9l2.8 5.7 6.3.9-4.55 4.45 1.07 6.25L12 17.25 6.38 20.2l1.07-6.25L2.9 9.5l6.3-.9Z";

export const ratingWords = ["Not rated", "Rough", "Okay", "Good", "Great", "Excellent"] as const;

export type StarValue = 0 | 1 | 2 | 3 | 4 | 5;

export const starValues = [1, 2, 3, 4, 5] as const;

export const toStarValue = (value: number): StarValue =>
  value <= 0 ? 0 : value >= 5 ? 5 : value === 1 ? 1 : value === 2 ? 2 : value === 3 ? 3 : 4;
