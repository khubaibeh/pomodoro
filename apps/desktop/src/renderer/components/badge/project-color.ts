export type ProjectColor = "podcast" | "studio" | "personal" | "other";

export const projectColor = (project: string): ProjectColor => {
  const key = project.trim().toLowerCase();
  return key === "podcast" || key === "studio" || key === "personal" ? key : "other";
};
