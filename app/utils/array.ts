export const withoutFalse = <T>(items: (T | false)[]) => items.filter((item): item is T => item !== false);
