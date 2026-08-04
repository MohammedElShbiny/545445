export const getEmergencyNumberByCountry = (countryCode: string): string => {
  const codes: Record<string, string> = {
    'US': '911',
    'CA': '911',
    'GB': '999',
    'EG': '123', // Ambulance in Egypt
    'SA': '997', // Ambulance in Saudi Arabia
    'AE': '998', // Ambulance in UAE
    'JO': '199', // Civil defense/Ambulance in Jordan
    'LB': '140', // Red Cross in Lebanon
    'QA': '999',
    'KW': '112',
    'OM': '9999',
    'BH': '999',
    'MA': '15',  // Ambulance in Morocco
    'DZ': '14',  // Civil protection in Algeria
    'TN': '190', // Ambulance in Tunisia
    'AU': '000',
    'NZ': '111',
    'IN': '112',
    'JP': '119',
    'CN': '120',
  };
  return codes[countryCode.toUpperCase()] || '112'; // 112 is a common GSM emergency number globally
};

export const fetchEmergencyNumber = async (): Promise<string> => {
  // First try locale or timeZone fallback
  let localeCountry = '';
  try {
    const lang = navigator.language || '';
    if (lang.includes('-')) {
      localeCountry = lang.split('-')[1].toUpperCase();
    }
  } catch (e) {
    // Ignore browser restriction errors
  }

  try {
    const controller = new AbortController();
    const timeoutId = setTimeout(() => controller.abort(), 2500);

    // Using GeoJS for IP to location (free, no API key required)
    const response = await fetch('https://get.geojs.io/v1/ip/geo.json', {
      signal: controller.signal,
    }).catch(() => null);

    clearTimeout(timeoutId);

    if (response && response.ok) {
      const data = await response.json().catch(() => null);
      if (data && data.country_code) {
        return getEmergencyNumberByCountry(data.country_code);
      }
    }
  } catch (error) {
    // Silent fallback
  }

  if (localeCountry) {
    return getEmergencyNumberByCountry(localeCountry);
  }

  return '112'; // Global GSM emergency number fallback
};
