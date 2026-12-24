export const ALL_FILTER_VALUE = 'all' as const;

export interface FilterOption<T extends string = string> {
  value: T;
  label: string;
}