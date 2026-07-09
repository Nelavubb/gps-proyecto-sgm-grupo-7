export function getTimeRemaining(fechaSla: string | null) {
  if (!fechaSla) {
    return {
      isExpired: false,
      text: 'Sin SLA',
      colorClass: 'text-stone-500',
      exactDate: '',
    };
  }

  const now = new Date().getTime();
  const target = new Date(fechaSla).getTime();
  const diff = target - now;
  const isExpired = diff < 0;

  const absDiff = Math.abs(diff);
  const hours = Math.floor(absDiff / (1000 * 60 * 60));
  const minutes = Math.floor((absDiff % (1000 * 60 * 60)) / (1000 * 60));

  let timeString: string;
  if (hours >= 24) {
    const days = Math.floor(hours / 24);
    const remainingHours = hours % 24;
    timeString = `${days} d${remainingHours > 0 ? ` ${remainingHours} h` : ''}`;
  } else if (hours > 0) {
    timeString = `${hours}h ${minutes}m`;
  } else {
    timeString = `${minutes} min`;
  }

  let text: string;
  let colorClass: string;

  if (isExpired) {
    text = `Vencido hace ${timeString}`;
    colorClass = 'text-red-600 font-bold';
  } else {
    text = `Vence en ${timeString}`;
    if (hours < 4) {
      colorClass = 'text-amber-600 font-semibold'; // Cerca de vencer
    } else {
      colorClass = 'text-emerald-600 font-medium';
    }
  }

  const exactDate = new Date(fechaSla).toLocaleString('es-CL', {
    day: '2-digit',
    month: '2-digit',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  });

  return {
    isExpired,
    text,
    colorClass,
    exactDate,
  };
}
