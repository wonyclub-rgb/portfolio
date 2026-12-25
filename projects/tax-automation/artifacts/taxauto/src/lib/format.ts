export function formatCurrency(amount: number) {
  return new Intl.NumberFormat("ko-KR", {
    style: "currency",
    currency: "KRW",
  }).format(amount);
}

export function formatNumber(amount: number) {
  return new Intl.NumberFormat("ko-KR").format(amount);
}

export function formatTime(minutes: number) {
  const hours = Math.floor(minutes / 60);
  const mins = minutes % 60;
  if (hours > 0) {
    return `${hours}시간 ${mins > 0 ? `${mins}분` : ''}`;
  }
  return `${mins}분`;
}
