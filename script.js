
const searchBtn = document.getElementById("searchBtn");
const cityInput = document.getElementById("cityInput");
const forecastList = document.getElementById("forecastList");
const message = document.getElementById("message");

let weatherData;
let cityName;

// Search city

async function searchWeather() {
    const city = cityInput.value.trim();

    if (!city) {
        message.textContent = "Please enter a city name.";
        return;
    }

    try {
        searchBtn.disabled = true;
        searchBtn.textContent = "Loading...";
        message.textContent = "";

        const geoResponse = await fetch(
            `https://geocoding-api.open-meteo.com/v1/search?name=${encodeURIComponent(city)}&count=1`
        );

        if (!geoResponse.ok) {
            throw new Error("City search failed");
        }

        const geoData = await geoResponse.json();

        if (!geoData.results || geoData.results.length === 0) {
            message.textContent = "City not found.";
            return;
        }

        const place = geoData.results[0];
        cityName = place.name;

        const weatherResponse = await fetch(
            `https://api.open-meteo.com/v1/forecast?latitude=${place.latitude}&longitude=${place.longitude}&current=temperature_2m,relative_humidity_2m,apparent_temperature,weather_code,wind_speed_10m&hourly=temperature_2m,relative_humidity_2m,apparent_temperature,weather_code,wind_speed_10m&daily=weather_code,temperature_2m_max&forecast_days=7&timezone=auto`
        );

        if (!weatherResponse.ok) {
            throw new Error("Weather data unavailable");
        }

        weatherData = await weatherResponse.json();

        displayCurrentWeather();
        displayForecast();

    } catch (error) {
        console.error(error);
        message.textContent = "Unable to load weather. Please try again.";

    } finally {
        searchBtn.disabled = false;
        searchBtn.textContent = "Search";
    }
}


// Weather description

function getDescription(code) {
    if (code === 0) return "Clear sky";
    if ([1, 2, 3].includes(code)) return "Partly cloudy";
    if ([45, 48].includes(code)) return "Foggy";
    if ([51, 53, 55, 56, 57].includes(code)) return "Drizzle";
    if ([61, 63, 65, 66, 67].includes(code)) return "Rainy";
    if ([71, 73, 75, 77].includes(code)) return "Snowy";
    if ([80, 81, 82].includes(code)) return "Rain showers";
    if ([85, 86].includes(code)) return "Snow showers";
    if ([95, 96, 99].includes(code)) return "Thunderstorm";

    return "Unknown weather";
}


// Weather icon

function getIcon(code) {
    if (code === 0) return "☀️";
    if ([1, 2].includes(code)) return "🌤️";
    if (code === 3) return "☁️";
    if ([45, 48].includes(code)) return "🌫️";
    if ([51, 53, 55, 56, 57].includes(code)) return "🌦️";
    if ([61, 63, 65, 66, 67, 80, 81, 82].includes(code)) return "🌧️";
    if ([71, 73, 75, 77, 85, 86].includes(code)) return "❄️";
    if ([95, 96, 99].includes(code)) return "⛈️";

    return "🌡️";
}


// Update main card

function updateMainCard(temperature, code, humidity, wind, feelsLike, day = "") {

    document.querySelector(".city").textContent =
        day ? `${cityName} • ${day}` : cityName;

    document.querySelector(".temperature").textContent =
        Math.round(temperature) + "°";

    document.querySelector(".description").textContent =
        getDescription(code);

    document.querySelector(".weather-icon").textContent =
        getIcon(code);

    const details = document.querySelectorAll(".detail h3");

    details[0].textContent = humidity + "%";
    details[1].textContent = wind + " km/h";
    details[2].textContent = Math.round(feelsLike) + "°";
}


// Current weather

function displayCurrentWeather() {
    const current = weatherData.current;

    updateMainCard(
        current.temperature_2m,
        current.weather_code,
        current.relative_humidity_2m,
        current.wind_speed_10m,
        current.apparent_temperature
    );
}


// Seven day forecast


function displayForecast() {
    forecastList.innerHTML = "";

    const daily = weatherData.daily;

    // Sort forecast dates in chronological order
    const forecastDays = daily.time.map((date, index) => ({
        date: date,
        index: index
    })).sort((a, b) => a.date.localeCompare(b.date));

    forecastDays.forEach((item, position) => {
        const dateObject = new Date(item.date + "T12:00:00");

        const day = position === 0
            ? "Today"
            : dateObject.toLocaleDateString("en-US", {
                weekday: "short"
            });

        const formattedDate = dateObject.toLocaleDateString("en-US", {
            day: "numeric",
            month: "short"
        });

        const card = document.createElement("div");

        card.className = "forecast-item";

        if (position === 0) {
            card.classList.add("active");
        }

        card.innerHTML = `
            <p>${day}</p>
            <span>${formattedDate}</span>
            <div>${getIcon(daily.weather_code[item.index])}</div>
            <h4>${Math.round(daily.temperature_2m_max[item.index])}°</h4>
        `;

        card.addEventListener("click", () => {
            document.querySelectorAll(".forecast-item").forEach(item => {
                item.classList.remove("active");
            });

            card.classList.add("active");

            displaySelectedDay(item.index);
        });

        forecastList.appendChild(card);
    });

    // Show today's forecast in the main card
    displaySelectedDay(forecastDays[0].index);
}



// Selected day weather

function displaySelectedDay(index) {
    const daily = weatherData.daily;
    const hourly = weatherData.hourly;

    const date = daily.time[index];

    const hourIndex = hourly.time.findIndex(time =>
        time.startsWith(date + "T12:00")
    );

    if (hourIndex === -1) {
        message.textContent = "Forecast details are unavailable.";
        return;
    }

    message.textContent = "";

    const day = new Date(date + "T12:00:00").toLocaleDateString(
        "en-US",
        { weekday: "long" }
    );

    updateMainCard(
        hourly.temperature_2m[hourIndex],
        hourly.weather_code[hourIndex],
        hourly.relative_humidity_2m[hourIndex],
        hourly.wind_speed_10m[hourIndex],
        hourly.apparent_temperature[hourIndex],
        day
    );
}


// Search button

searchBtn.addEventListener("click", searchWeather);


// Enter key

cityInput.addEventListener("keydown", function(event) {
    if (event.key === "Enter") {
        searchWeather();
    }
});
cityInput.value = "Kozhikode";
searchWeather();