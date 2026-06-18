// js/app.js
const cityInput = document.getElementById('cityInput');
const searchBtn = document.getElementById('searchBtn');
const locationBtn = document.getElementById('locationBtn');
const weatherCard = document.getElementById('weatherCard');
const body = document.body;

let rainContainer = null;
let cloudsRoot = document.getElementById('clouds');
let sunElement = null;

function getWeatherClass(code) {
    if ([0, 1].includes(code)) return 'sunny';
    if ([2, 3, 45, 48].includes(code)) return 'cloudy';
    if ([51, 61, 63, 65, 80, 81, 82].includes(code)) return 'rainy';
    return 'default';
}

function createRain() {
    if (rainContainer) rainContainer.remove();
    
    rainContainer = document.createElement('div');
    rainContainer.className = 'rain';
    document.body.appendChild(rainContainer);

    for (let i = 0; i < 80; i++) {
        const drop = document.createElement('div');
        drop.className = 'drop';
        drop.style.left = Math.random() * 100 + '%';
        drop.style.animationDuration = (Math.random() * 0.6 + 0.4) + 's';
        drop.style.animationDelay = Math.random() * 2 + 's';
        drop.style.opacity = Math.random() * 0.6 + 0.4;
        rainContainer.appendChild(drop);
    }
}

function createSun() {
    removeSun();
    sunElement = document.createElement('div');
    sunElement.className = 'sun';
    document.body.appendChild(sunElement);
}

function removeSun() {
    if (sunElement) {
        sunElement.remove();
        sunElement = null;
    }
}

function createClouds(weatherClass) {
    // Asegura contenedor
    cloudsRoot = cloudsRoot || document.getElementById('clouds') || (() => {
        const el = document.createElement('div'); el.className = 'clouds'; document.body.appendChild(el); return el;
    })();

    // Limpia nubes previas
    cloudsRoot.innerHTML = '';

    if (weatherClass === 'sunny') {
        // Sol + pocas nubes
        createSun();
        const count = 3;
        for (let i = 0; i < count; i++) {
            const c = document.createElement('div');
            c.className = 'cloud ' + (i % 3 === 0 ? 'small' : 'medium');
            c.style.left = (i * 25 + Math.random() * 10) + '%';
            c.style.top = (10 + Math.random() * 15) + '%';
            c.style.animationDuration = (40 + Math.random() * 40) + 's';
            c.style.opacity = 0.9 - Math.random() * 0.35;
            cloudsRoot.appendChild(c);
        }
    } else if (weatherClass === 'cloudy' || weatherClass === 'default') {
        removeSun();
        const count = 7;
        for (let i = 0; i < count; i++) {
            const sz = (i % 3 === 0) ? 'large' : (i % 2 === 0 ? 'medium' : 'small');
            const c = document.createElement('div');
            c.className = 'cloud ' + sz;
            c.style.left = (i * 14 - 20 + Math.random() * 30) + '%';
            c.style.top = (5 + Math.random() * 40) + '%';
            c.style.animationDuration = (30 + Math.random() * 50) + 's';
            c.style.opacity = 0.85 - Math.random() * 0.3;
            cloudsRoot.appendChild(c);
        }
    } else if (weatherClass === 'rainy') {
        removeSun();
        const count = 5;
        for (let i = 0; i < count; i++) {
            const sz = (i % 2 === 0) ? 'large' : 'medium';
            const c = document.createElement('div');
            c.className = 'cloud ' + sz;
            c.style.left = (i * 18 - 10 + Math.random() * 25) + '%';
            c.style.top = (2 + Math.random() * 28) + '%';
            c.style.animationDuration = (25 + Math.random() * 35) + 's';
            c.style.opacity = 0.88 - Math.random() * 0.35;
            cloudsRoot.appendChild(c);
        }
    } else {
        removeSun();
    }
}

function removeRain() {
    if (rainContainer) {
        rainContainer.remove();
        rainContainer = null;
    }
}

async function getCoordinates(city) {
    // Intentos con normalización para manejar acentos y variantes
    const tidy = txt => txt.split(',')[0].trim();
    const removeDiacritics = s => s.normalize('NFD').replace(/\p{Diacritic}/gu, '');

    const attempts = [city, removeDiacritics(city)];
    for (let i = 0; i < attempts.length; i++) {
        const cleanCity = tidy(attempts[i]);
        const url = `https://geocoding-api.open-meteo.com/v1/search?name=${encodeURIComponent(cleanCity)}&count=10&language=es&format=json`;
        try {
            const response = await fetch(url);
            if (!response.ok) continue;
            const data = await response.json();
            if (data.results && data.results.length > 0) return data.results[0];
        } catch (e) {
            // intenta siguiente
            continue;
        }
    }

    // Como último recurso intenta buscar solo la primera palabra
    const firstWord = city.split(' ')[0];
    if (firstWord && firstWord.length > 2) {
        const url2 = `https://geocoding-api.open-meteo.com/v1/search?name=${encodeURIComponent(firstWord)}&count=5&language=es&format=json`;
        const resp2 = await fetch(url2);
        const d2 = await resp2.json();
        if (d2.results && d2.results.length > 0) return d2.results[0];
    }

    throw new Error('Ciudad no encontrada');
}

async function getWeather(lat, lon, cityName) {
    const url = `https://api.open-meteo.com/v1/forecast?latitude=${lat}&longitude=${lon}&current=temperature_2m,relative_humidity_2m,apparent_temperature,weather_code,wind_speed_10m&daily=weather_code,temperature_2m_max,temperature_2m_min&timezone=auto`;
    
    const response = await fetch(url);
    if (!response.ok) throw new Error('Error en el servicio');
    
    const data = await response.json();
    displayWeather(data, cityName);
}

function getWeatherDescription(code) {
    const desc = {
        0: "Cielo despejado ☀️", 1: "Principalmente despejado 🌤️",
        2: "Parcialmente nublado ⛅", 3: "Nublado ☁️",
        45: "Niebla 🌫️", 61: "Lluvia ligera 🌧️",
        80: "Chubascos 🌦️"
    };
    return desc[code] || "Condiciones variables";
}

const regionNames = typeof Intl !== 'undefined' && Intl.DisplayNames ? new Intl.DisplayNames(['es'], { type: 'region' }) : null;

function getCountryName(code) {
    if (!code) return '';
    try {
        return regionNames?.of(code.toUpperCase()) || code.toUpperCase();
    } catch {
        return code.toUpperCase();
    }
}

function getDisplayName(location) {
    if (!location) return '';
    const name = location.name || '';
    const country = location.country || (location.country_code ? getCountryName(location.country_code) : '');
    return country ? `${name}, ${country}` : name;
}

function getWeatherIcon(code) {
    // map some common codes to icons
    const map = {
        0: '☀️', 1: '🌤️', 2: '⛅', 3: '☁️',
        45: '🌫️', 48: '🌫️',
        51: '🌦️', 53: '🌧️', 55: '🌧️',
        61: '🌧️', 63: '🌧️', 65: '🌧️',
        71: '❄️', 73: '❄️', 75: '❄️',
        80: '🌦️', 81: '🌧️', 82: '🌧️',
        95: '⛈️', 96: '⛈️', 99: '⛈️'
    };
    return map[code] || '🌤️';
}

function displayWeather(data, cityName) {
    const current = data.current;
    const daily = data.daily;
    const weatherClass = getWeatherClass(current.weather_code);

    body.className = weatherClass;

    // Control de nubes
    createClouds(weatherClass);

    // Efecto lluvia
    if (weatherClass === 'rainy') createRain();
    else removeRain();

    const icon = getWeatherIcon(current.weather_code);
    const now = new Date();
    const months = ['ene','feb','mar','abr','may','jun','jul','ago','sep','oct','nov','dic'];
    const lastUpdate = `Última actualización: ${String(now.getDate()).padStart(2,'0')} ${months[now.getMonth()]} ${now.getFullYear()} - ${String(now.getHours()).padStart(2,'0')}:${String(now.getMinutes()).padStart(2,'0')}`;

    const html = `
        <div class="weather-main">
            <div class="city">${cityName}</div>
            <div class="weather-top">
                <span class="weather-icon">${icon}</span>
                <div class="temperature">${Math.round(current.temperature_2m)}°</div>
            </div>
            <div class="description"><span class="state-badge">${getWeatherDescription(current.weather_code)}</span></div>
            <div class="last-update">${lastUpdate}</div>
        </div>
        <div class="details">
            <div class="detail-item"><span>💧 Humedad</span><span>${current.relative_humidity_2m}%</span></div>
            <div class="detail-item"><span>🌡 Sensación</span><span>${Math.round(current.apparent_temperature)}°C</span></div>
            <div class="detail-item"><span>💨 Viento</span><span>${Math.round(current.wind_speed_10m)} km/h</span></div>
        </div>

        <div class="forecast">
            <h3>Pronóstico - Próximos 5 días</h3>
            <div class="forecast-days">
                ${daily.time.slice(0, 5).map((date, i) => `
                    <div class="forecast-day">
                        <div style="font-weight:600">${new Date(date).toLocaleDateString('es-ES', {weekday: 'short', day: 'numeric'})}</div>
                        <div style="margin-top:6px; font-size:0.95rem">${Math.round(daily.temperature_2m_max[i])}° / ${Math.round(daily.temperature_2m_min[i])}°</div>
                    </div>
                `).join('')}
            </div>
        </div>
    `;

    weatherCard.innerHTML = html;
    weatherCard.style.display = 'block';

    // Mostrar advertencias o recomendaciones según el clima
    showAlerts(current, weatherClass);
}

function showAlerts(current, weatherClass) {
    // Elimina alerta previa
    const prev = weatherCard.querySelector('.alert');
    if (prev) prev.remove();

    let msg = null;
    let cls = 'warn';

    if (weatherClass === 'rainy') {
        msg = 'Está lloviendo — lleva paraguas ☔';
        cls = 'rainy';
    } else if (weatherClass === 'sunny' && current.temperature_2m >= 30) {
        msg = 'Hace mucho sol — usa protector solar y mantente hidratado ☀️';
        cls = 'sunny';
    } else if (current.wind_speed_10m >= 50) {
        msg = 'Viento fuerte — sujeta objetos y evita zonas expuestas 💨';
        cls = 'warn';
    } else if (current.relative_humidity_2m >= 95) {
        msg = 'Alta humedad — ten cuidado con superficies resbalosas';
        cls = 'warn';
    }

    if (msg) {
        const alert = document.createElement('div');
        alert.className = 'alert ' + cls;
        alert.textContent = msg;

        // Insertar debajo del encabezado principal dentro de weatherCard
        const main = weatherCard.querySelector('.weather-main');
        if (main) main.insertAdjacentElement('afterend', alert);
        else weatherCard.insertAdjacentElement('afterbegin', alert);
    }
}

function showError(message) {
    body.className = 'default';
    removeRain();
    weatherCard.innerHTML = `<div class="error"><p>⚠️ ${message}</p><p>Prueba con: <strong>Tuxtla Gutiérrez</strong></p></div>`;
    weatherCard.style.display = 'block';
}

// Eventos
searchBtn.addEventListener('click', async () => {
    const city = cityInput.value.trim();
    if (!city) return;
    weatherCard.innerHTML = `<div class="loader"><div class="spinner"></div><div>Buscando clima...</div></div>`;
    weatherCard.style.display = 'block';

    try {
        const loc = await getCoordinates(city);
        const displayName = getDisplayName(loc);
        await getWeather(loc.latitude, loc.longitude, displayName);
    }
    catch (e) {
        showError(e.message);
    }
});


locationBtn.addEventListener('click', async () => {
    if (!navigator.geolocation) return showError("Geolocalización no soportada");

    weatherCard.innerHTML = '<p style="text-align:center; padding:50px;">Obteniendo ubicación...</p>';
    weatherCard.style.display = 'block';

    navigator.geolocation.getCurrentPosition(async (pos) => {
        try {
            const lat = pos.coords.latitude;
            const lon = pos.coords.longitude;
            weatherCard.innerHTML = `<div class="loader"><div class="spinner"></div><div>Buscando clima...</div></div>`;
            const res = await fetch(`https://geocoding-api.open-meteo.com/v1/search?latitude=${lat}&longitude=${lon}&count=1&language=es`);
            const data = await res.json();
            const res0 = data.results?.[0];
            const cityName = res0 ? getDisplayName(res0) : "Tu ubicación";
            await getWeather(lat, lon, cityName);
        } catch {
            showError("Error al obtener clima de tu ubicación");
        }
    }, () => showError("Permiso de ubicación denegado"));
});

cityInput.addEventListener('keydown', e => { if (e.key === 'Enter') { e.preventDefault(); searchBtn.click(); } });

// Inicio
window.onload = () => {
    cityInput.value = "Tuxtla Gutiérrez";
    searchBtn.click();
};

// Icon-only toggle removed: UI uses icon-only styles by default for location button.