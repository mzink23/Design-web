(() => {
  const widget = document.querySelector('.weather');
  const temperature = widget.querySelector('strong');
  const summary = widget.querySelector('small');
  const icon = widget.querySelector('path');
  const clouds = icon.getAttribute('d');
  const beijing = { latitude: 39.90, longitude: 116.41, label: '北京' };

  function locate() {
    return new Promise(resolve => {
      if (!navigator.geolocation) return resolve(beijing);
      // A pending permission prompt does not count toward the browser timeout.
      const timer = setTimeout(() => resolve(beijing), 10000);
      const finish = place => {
        clearTimeout(timer);
        resolve(place);
      };
      navigator.geolocation.getCurrentPosition(
        ({ coords }) => finish({ latitude: coords.latitude, longitude: coords.longitude, label: '当地' }),
        () => finish(beijing),
        { timeout: 7000, maximumAge: 900000 }
      );
    }).catch(() => beijing);
  }

  async function resolveCity(place) {
    const params = new URLSearchParams({
      latitude: place.latitude.toFixed(2),
      longitude: place.longitude.toFixed(2),
      localityLanguage: 'zh'
    });
    try {
      const response = await fetch('https://api.bigdatacloud.net/data/reverse-geocode-client?' + params, {
        signal: AbortSignal.timeout(6000), referrerPolicy: 'no-referrer'
      });
      if (!response.ok) return;
      const { city, locality, principalSubdivision } = await response.json();
      const name = city || principalSubdivision?.match(/^(北京|上海|天津|重庆)市?$/)?.[1] || locality;
      if (name) place.label = name.replace(/市$/, '');
    } catch {
      // Weather remains available even when the city lookup fails.
    }
  }

  function condition(code) {
    if (code === 0) return ['晴', 'M20 14a6 6 0 1 1-12 0 6 6 0 1 1 12 0M14 2v3m0 18v3M2 14h3m18 0h3M5 5l2 2m14 14 2 2M5 23l2-2M21 7l2-2'];
    if (code <= 3) return [code === 3 ? '阴' : '多云', clouds];
    if (code <= 48) return ['雾', 'M4 9h19M2 14h17M7 19h18'];
    if (code >= 95) return ['雷雨', 'M16 2 5 16h8l-2 10 12-15h-9Z'];
    if ((code >= 71 && code <= 77) || code >= 85) return ['雪', 'M14 2v24M4 8l20 12M4 20 24 8M11 4l3 3 3-3M11 24l3-3 3 3'];
    return ['雨', 'M5 16a4 4 0 0 1 1-8 7 7 0 0 1 13 0 4 4 0 0 1 1 8ZM9 19l-2 5m8-5-2 5m8-5-2 5'];
  }

  async function update(place) {
    const params = new URLSearchParams({
      latitude: place.latitude.toFixed(2),
      longitude: place.longitude.toFixed(2),
      current: 'temperature_2m,weather_code'
    });
    try {
      const response = await fetch('https://api.open-meteo.com/v1/forecast?' + params, {
        signal: AbortSignal.timeout(8000), referrerPolicy: 'no-referrer'
      });
      if (!response.ok) throw Error();
      const { current } = await response.json();
      if (!Number.isFinite(current?.temperature_2m) || !Number.isFinite(current.weather_code)) throw Error();
      const [label, path] = condition(current.weather_code);
      icon.setAttribute('d', path);
      temperature.textContent = Math.round(current.temperature_2m) + '°C';
      summary.textContent = place.label + ' · ' + label;
    } catch {
      if (place !== beijing) return update(beijing);
      temperature.textContent = '—°C';
      summary.textContent = '天气暂不可用';
    }
  }

  locate().then(async place => {
    if (place !== beijing) await resolveCity(place);
    update(place);
    setInterval(() => { if (!document.hidden) update(place); }, 900000);
  });
})();
