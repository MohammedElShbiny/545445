export interface CalculatedAge {
  years: number;
  months: number;
  days: number;
  formattedTextAr: string;
  formattedTextEn: string;
  isBirthdayToday: boolean;
  nextBirthdayDays: number;
}

export const calculateHeroAgeDetails = (
  birthYear: number | '',
  birthMonth: number | '',
  birthDay: number | ''
): CalculatedAge | null => {
  if (!birthYear || !birthMonth || !birthDay) return null;

  const today = new Date();
  const currentYear = today.getFullYear();
  const currentMonth = today.getMonth() + 1; // 1-indexed
  const currentDate = today.getDate();

  let years = currentYear - Number(birthYear);
  let months = currentMonth - Number(birthMonth);
  let days = currentDate - Number(birthDay);

  if (days < 0) {
    months -= 1;
    // get days in previous month
    const prevMonthDate = new Date(currentYear, currentMonth - 1, 0);
    days += prevMonthDate.getDate();
  }

  if (months < 0) {
    years -= 1;
    months += 12;
  }

  if (years < 0) {
    return null; // invalid future date
  }

  const isBirthdayToday = (Number(birthMonth) === currentMonth) && (Number(birthDay) === currentDate);

  // Calculate days until next birthday
  let nextBirthday = new Date(currentYear, Number(birthMonth) - 1, Number(birthDay));
  if (nextBirthday < today && !isBirthdayToday) {
    nextBirthday = new Date(currentYear + 1, Number(birthMonth) - 1, Number(birthDay));
  }
  const diffTime = nextBirthday.getTime() - today.getTime();
  const nextBirthdayDays = Math.ceil(diffTime / (1000 * 60 * 60 * 24));

  let formattedTextAr = `${years} سنة`;
  if (months > 0) {
    formattedTextAr += ` و ${months} أشهر`;
  }

  let formattedTextEn = `${years} ${years === 1 ? 'year' : 'years'}`;
  if (months > 0) {
    formattedTextEn += ` & ${months} ${months === 1 ? 'month' : 'months'}`;
  }

  return {
    years,
    months,
    days,
    formattedTextAr,
    formattedTextEn,
    isBirthdayToday,
    nextBirthdayDays: isBirthdayToday ? 0 : nextBirthdayDays
  };
};
