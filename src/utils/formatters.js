const zhDateFormatter = new Intl.DateTimeFormat("zh-TW", {
  year: "numeric",
  month: "2-digit",
  day: "2-digit",
});

export const formatDate = (value) => {
  if (!value) {
    return "未填";
  }

  const date = value instanceof Date ? value : new Date(value);
  if (Number.isNaN(date.getTime())) {
    return "未填";
  }

  return zhDateFormatter.format(date);
};

export const formatNumber = (value, digits = 0) => {
  const numericValue = Number(value ?? 0);
  return new Intl.NumberFormat("zh-TW", {
    minimumFractionDigits: digits,
    maximumFractionDigits: digits,
  }).format(Number.isFinite(numericValue) ? numericValue : 0);
};

export const formatCurrency = (value) =>
  new Intl.NumberFormat("zh-TW", {
    style: "currency",
    currency: "TWD",
    maximumFractionDigits: 0,
  }).format(Number(value ?? 0));

export const formatDuration = (value) => `${formatNumber(value, 1)} 天`;

export const formatPercent = (value) =>
  `${new Intl.NumberFormat("zh-TW", {
    minimumFractionDigits: 0,
    maximumFractionDigits: 1,
  }).format(Number(value ?? 0))}%`;

export const formatDateInputValue = (value) => {
  if (!value) {
    return "";
  }

  const date = value instanceof Date ? value : new Date(value);
  if (Number.isNaN(date.getTime())) {
    return "";
  }

  return date.toISOString().slice(0, 10);
};
