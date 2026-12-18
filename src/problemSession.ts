// A preview jump deliberately starts an empty book. Keep only the problem
// signatures in this tab, separate from the child's assessment and rewards.
export class ProblemSession {
  private key: string;
  private solved: string[] = [];

  constructor(slot: string) {
    this.key = "turntail-answered:" + slot;
    try {
      const saved = JSON.parse(sessionStorage.getItem(this.key) ?? "[]");
      if (Array.isArray(saved) && saved.every((s) => typeof s === "string"))
        this.solved = saved;
    } catch {
      // Private browsing can disable storage. Keep using memory.
    }
  }

  get answered(): readonly string[] {
    return this.solved;
  }

  remember(signature: string) {
    this.solved = this.solved.filter((s) => s !== signature);
    this.solved.push(signature);
    this.persist();
  }

  restart() {
    this.solved = [];
    this.persist();
  }

  private persist() {
    try {
      sessionStorage.setItem(this.key, JSON.stringify(this.solved));
    } catch {
      // The in-memory list still works for this page.
    }
  }
}

// Same intervals as the original book. The route supplies the clock and
// persists the due date. Never read the preview tab for a child's review.
export const reviewIntervals = [1, 7, 21, 42] as const;

export function nextLoadReview(at: number, successfulReviews: number) {
  const index = Math.min(reviewIntervals.length - 1, Math.max(0, Math.floor(successfulReviews)));
  return at + reviewIntervals[index] * 86400000;
}
