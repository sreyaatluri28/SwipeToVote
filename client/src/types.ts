export type VoteChoice = "yes" | "no";

export type Item = {
  id: string;
  label: string;
  description: string;
  imageUrl: string;
};

export type ResultRow = {
  id: string;
  label: string;
  description: string;
  imageUrl: string;
  yesCount: number;
  noCount: number;
  totalVotes: number;
  yesRate: number;
  noRate: number;
  divisiveness: number;
  skipped: boolean;
};

export type SortMode = "most-loved" | "most-hated" | "most-divisive" | "most-voted";
