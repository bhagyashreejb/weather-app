/**
 * SKYCRED runtime config.
 *
 * This key ships to the browser by design: the app is a static page with no
 * backend, so the WeatherAPI key is always publicly readable. Use your own
 * free key from https://www.weatherapi.com/ for a rebuild. The same value is
 * mirrored in .env (WEATHER_API_KEY) for local tooling.
 */
window.SKYCRED_CONFIG = {
  WEATHER_API_KEY: '3ffab7634caf4c1cb6063306261912'
};
