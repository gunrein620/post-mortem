import type { Category } from "@/lib/types";

export type CategoryMeta = {
  id: Category;
  label: string;
  description: string;
  noteClass: string;
  columnClass: string;
  ringClass: string;
};

export const CATEGORIES: CategoryMeta[] = [
  {
    id: "went_well",
    label: "잘한 점",
    description: "계속 가져가고 싶은 좋은 흐름",
    noteClass: "bg-emerald-100 text-emerald-950 border-emerald-200",
    columnClass: "bg-emerald-50/80 border-emerald-100",
    ringClass: "ring-emerald-300"
  },
  {
    id: "could_be_better",
    label: "아쉬운 점",
    description: "다음에는 덜 아프게 만들 부분",
    noteClass: "bg-rose-100 text-rose-950 border-rose-200",
    columnClass: "bg-rose-50/80 border-rose-100",
    ringClass: "ring-rose-300"
  },
  {
    id: "learned",
    label: "배운 점",
    description: "팀에 남은 발견과 배움",
    noteClass: "bg-sky-100 text-sky-950 border-sky-200",
    columnClass: "bg-sky-50/80 border-sky-100",
    ringClass: "ring-sky-300"
  },
  {
    id: "try_next",
    label: "다음에 시도할 점",
    description: "다음 스프린트의 작은 실험",
    noteClass: "bg-violet-100 text-violet-950 border-violet-200",
    columnClass: "bg-violet-50/80 border-violet-100",
    ringClass: "ring-violet-300"
  }
];

export const UNCATEGORIZED: CategoryMeta = {
  id: "uncategorized",
  label: "미분류",
  description: "팀원이 먼저 자유롭게 붙인 포스트잇",
  noteClass: "bg-amber-100 text-amber-950 border-amber-200",
  columnClass: "bg-amber-50/90 border-amber-100",
  ringClass: "ring-amber-300"
};

export const ALL_CATEGORIES = [UNCATEGORIZED, ...CATEGORIES] as const;

export function getCategoryMeta(category: Category) {
  return ALL_CATEGORIES.find((item) => item.id === category) ?? UNCATEGORIZED;
}
