export const startOfToday = () => {
  const date = new Date();
  date.setHours(0, 0, 0, 0);
  return date;
};

export const parseDatetimeLocal = (value: string) => {
  if (!value || !value.includes("T")) return { date: "", time: "" };
  const [date, time] = value.split("T");
  return { date: date ?? "", time: time?.slice(0, 5) ?? "" };
};

export const buildDatetimeLocal = (date: string, time: string) => {
  if (!date) return "";
  return `${date}T${time || "00:00"}`;
};

export const toIso = (value: string) => {
  if (!value) return "";
  const date = new Date(value);
  return Number.isNaN(date.getTime()) ? "" : date.toISOString();
};

export const isPastDay = (value: string) => {
  if (!value) return false;
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return false;
  date.setHours(0, 0, 0, 0);
  return date < startOfToday();
};
