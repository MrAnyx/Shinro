export const isFutureDate = (date?: string | Date | null) => !!date && new Date(date) > new Date();
