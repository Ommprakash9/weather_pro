import React, { useEffect, useMemo, useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Search, MapPin, Wind, Droplets, Sun, Moon, Thermometer } from 'lucide-react';

const GEO_URL = 'https://geocoding-api.open-meteo.com/v1/search?count=5&language=en&format=json&name=';
const WEATHER_URL = 'https://api.open-meteo.com/v1/forecast';

function cn(...a){ return a.filter(Boolean).join(' ') }

function useWeather(city) {
  const [state, setState] = useState({ loading: false, error: null, data: null, loc: null, suggestions: [] });

  const searchCity = async (q) => {
    if (!q?.trim()) return;
    setState(s => ({...s, loading: true, error: null}));
    try {
      const res = await fetch(GEO_URL + encodeURIComponent(q));
      const geo = await res.json();
      if (!geo?.results?.length) {
        setState(s => ({...s, loading: false, error: 'City not found', suggestions: []}));
        return;
      }
      const loc = geo.results[0];
      setState(s => ({...s, loc, suggestions: geo.results.slice(0,5)}));
      await fetchWeather(loc.latitude, loc.longitude);
    } catch (e) {
      setState(s => ({...s, loading:false, error: 'Failed to search city'}));
    }
  };

  const fetchWeather = async (lat, lon) => {
    setState(s => ({...s, loading: true, error: null}));
    try {
      const params = new URLSearchParams({
        latitude: lat, longitude: lon,
        current_weather: 'true',
        hourly: 'temperature_2m,relative_humidity_2m,wind_speed_10m',
        daily: 'weathercode,temperature_2m_max,temperature_2m_min',
        forecast_days: '7', timezone: 'auto'
      });
      const res = await fetch(`${WEATHER_URL}?${params.toString()}`);
      const data = await res.json();
      setState(s => ({...s, loading:false, data}));
    } catch (e) {
      setState(s => ({...s, loading:false, error:'Failed to fetch weather'}));
    }
  };

  const selectSuggestion = async (s) => {
    setState(x => ({...x, loc: s, suggestions: []}));
    await fetchWeather(s.latitude, s.longitude);
  };

  return { ...state, searchCity, selectSuggestion };
}

const WeatherIcon = ({ code, className }) => {
  // Simple mapping: sunny vs cloudy vs rain (not exhaustive)
  if (code === 0) return <Sun className={className} />;
  if ([1,2,3].includes(code)) return <Sun className={className} />;
  if ([45,48].includes(code)) return <Moon className={className} />;
  if ([51,53,55,61,63,65,80,81,82].includes(code)) return <Droplets className={className} />;
  return <Thermometer className={className} />;
};

export default function App(){
  const [query, setQuery] = useState('Bhubaneswar');
  const [unit, setUnit] = useState('C'); // C or F
  const { loading, error, data, loc, suggestions, searchCity, selectSuggestion } = useWeather();

  useEffect(()=>{ searchCity(query) },[]);

  const current = data?.current_weather;
  const hourly = data?.hourly;
  const daily = data?.daily;

  const tempC = current?.temperature ?? null;
  const temp = useMemo(()=> unit==='C'? tempC : (tempC!=null? (tempC*9/5+32): null), [unit, tempC]);

  return (
    <div className="min-h-screen bg-mesh relative overflow-hidden">
      {/* Glow orbs */}
      <div className="pointer-events-none absolute inset-0 mix-blend-screen opacity-50"></div>

      <main className="max-w-5xl mx-auto px-4 py-10">
        <header className="flex flex-col sm:flex-row items-center gap-4 justify-between mb-8">
          <motion.h1
            initial={{opacity:0,y:-10}} animate={{opacity:1,y:0}}
            className="text-3xl sm:text-4xl font-extrabold tracking-tight">
            Weather<span className="text-transparent bg-clip-text bg-gradient-to-r from-sky-400 to-fuchsia-400"> Pro</span>
          </motion.h1>

          <div className="flex items-center gap-3">
            <button
              onClick={()=> setUnit(u=> u==='C'?'F':'C')}
              className="badge">
              <Thermometer size={16}/> Unit: {unit}
            </button>
            {loc && (
              <span className="badge">
                <MapPin size={16}/> {loc.name}{loc.admin1?`, ${loc.admin1}`:''}{loc.country?`, ${loc.country}`:''}
              </span>
            )}
          </div>
        </header>

        {/* Search */}
        <div className="card p-4 sm:p-6 mb-6">
          <div className="flex gap-3">
            <div className="relative flex-1">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 opacity-60" size={18}/>
              <input
                className="input pl-10"
                placeholder="Search city (e.g., Bhubaneswar, Delhi, London)"
                value={query}
                onChange={e=> setQuery(e.target.value)}
                onKeyDown={(e)=> e.key==='Enter' && searchCity(query)}
              />
              <AnimatePresence>
                {suggestions?.length>0 && (
                  <motion.ul
                    initial={{opacity:0, y:8}} animate={{opacity:1, y:0}} exit={{opacity:0,y:8}}
                    className="absolute z-10 mt-2 w-full card p-2">
                    {suggestions.map((s,i)=> (
                      <li key={i}>
                        <button
                          onClick={()=> selectSuggestion(s)}
                          className="w-full text-left px-3 py-2 rounded-lg hover:bg-white/5">
                          {s.name}{s.admin1?`, ${s.admin1}`:''}{s.country?`, ${s.country}`:''}
                        </button>
                      </li>
                    ))}
                  </motion.ul>
                )}
              </AnimatePresence>
            </div>
            <button className="btn" onClick={()=> searchCity(query)}>Search</button>
          </div>
        </div>

        {/* Status */}
        <AnimatePresence>
          {loading && (
            <motion.div initial={{opacity:0}} animate={{opacity:1}} exit={{opacity:0}} className="card p-4 mb-6">
              <div className="animate-pulse h-4 w-28 mb-2 bg-white/10 rounded"></div>
              <div className="animate-pulse h-4 w-48 bg-white/10 rounded"></div>
            </motion.div>
          )}
        </AnimatePresence>
        {error && <div className="card p-4 mb-6 text-red-300">{error}</div>}

        {/* Content */}
        {current && (
          <motion.section layout className="grid md:grid-cols-3 gap-6">
            {/* Now card */}
            <motion.div layout className="card p-6 md:col-span-2">
              <div className="flex items-center gap-4">
                <WeatherIcon code={daily?.weathercode?.[0] ?? 0} className="w-14 h-14" />
                <div>
                  <div className="text-5xl font-extrabold leading-none">{temp != null ? Math.round(temp) : '--'}°{unit}</div>
                  <div className="opacity-80">{new Date(current.time).toLocaleString()}</div>
                </div>
              </div>
              <div className="mt-6 grid grid-cols-3 gap-4">
                <div className="card p-4">
                  <div className="opacity-70 text-sm">Wind</div>
                  <div className="flex items-center gap-2 text-lg font-semibold"><Wind size={18}/> {current.windspeed} km/h</div>
                </div>
                <div className="card p-4">
                  <div className="opacity-70 text-sm">Humidity</div>
                  <div className="flex items-center gap-2 text-lg font-semibold"><Droplets size={18}/> {hourly?.relative_humidity_2m?.[0] ?? '--'}%</div>
                </div>
                <div className="card p-4">
                  <div className="opacity-70 text-sm">Feels Like</div>
                  <div className="flex items-center gap-2 text-lg font-semibold"><Thermometer size={18}/> {temp != null ? Math.round(temp) : '--'}°{unit}</div>
                </div>
              </div>
            </motion.div>

            {/* 7-day Forecast */}
            <motion.div layout className="card p-6">
              <h3 className="font-semibold mb-3">7‑Day Forecast</h3>
              <ul className="space-y-2">
                {daily?.time?.map((t, i) => (
                  <li key={t} className="flex items-center justify-between rounded-xl px-3 py-2 hover:bg-white/5">
                    <span className="opacity-80">{new Date(t).toLocaleDateString(undefined, { weekday: 'short' })}</span>
                    <div className="flex items-center gap-2">
                      <WeatherIcon code={daily.weathercode[i]} className="w-4 h-4" />
                      <span className="tabular-nums">{Math.round(daily.temperature_2m_min[i])}° / <strong>{Math.round(daily.temperature_2m_max[i])}°</strong></span>
                    </div>
                  </li>
                ))}
              </ul>
            </motion.div>
          </motion.section>
        )}

        {!current && !loading && !error && (
          <div className="card p-8 text-center">
            <p className="opacity-80">Search a city to view current weather and a 7‑day forecast.</p>
          </div>
        )}

        <footer className="mt-10 opacity-70 text-center text-sm">
          Built with Open‑Meteo • No API key needed • Designed with Tailwind + Framer Motion
        </footer>
      </main>
    </div>
  );
}
