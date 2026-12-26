// app/projectx/utils/difficultyColor.ts

export function getDifficultyColor(difficulty: string): string {
  switch (difficulty) {
    case "Easy":
      return "text-ok";
    case "Medium":
      return "text-gold";
    case "Hard":
    case "Insane":
      return "text-alert";
    default:
      return "text-muted";
  }
}
