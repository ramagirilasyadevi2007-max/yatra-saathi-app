import { useEffect, useState } from "react";
import {
  Map, Shield, BookOpen, Wallet, Utensils, Car, Hotel, Compass,
  Sun, Cloud, CloudRain, CloudSnow, Users, Bell, ChevronRight, Loader2, MapPin, Calendar, LogOut
} from "lucide-react";
import QuickActionCard from "@/components/QuickActionCard";
import TripCard from "@/components/TripCard";
import SOSButton from "@/components/SOSButton";
import heroImage from "@/assets/hero-travel.jpg";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/hooks/useAuth";
import { useNavigate } from "react-router-dom";
import TravelChatSheet from "@/components/TravelChatSheet";

const quickActions = [
  { icon: Map, label: "Plan Trip", to: "/planner", colorClass: "text-primary", bgClass: "bg-sky-light" },
  { icon: Shield, label: "Safety", to: "/safety", colorClass: "text-rose", bgClass: "bg-rose-light" },
  { icon: BookOpen, label: "Diary", to: "/diary", colorClass: "text-emerald", bgClass: "bg-emerald-light" },
  { icon: Wallet, label: "Expenses", to: "/expenses", colorClass: "text-saffron", bgClass: "bg-saffron-light" },
  { icon: Compass, label: "Navigate", to: "/navigate", colorClass: "text-violet", bgClass: "bg-violet-light" },
  { icon: Utensils, label: "Food", to: "/food", colorClass: "text-amber", bgClass: "bg-amber-light" },
  { icon: Car, label: "Parking", to: "/parking", colorClass: "text-sky", bgClass: "bg-sky-light" },
  { icon: Hotel, label: "Stay", to: "/stay", colorClass: "text-saffron", bgClass: "bg-saffron-light" },
];

interface WeatherData {
  temperature: number;
  condition: string;
  icon: "sun" | "cloud" | "rain" | "snow";
}

interface Trip {
  id: string;
  destination: string;
  date_from: string | null;
  date_to: string | null;
  travelers: number | null;
  status: string;
}

const weatherCodeToCondition = (code: number): { condition: string; icon: "sun" | "cloud" | "rain" | "snow" } => {
  if (code === 0) return { condition: "Clear Sky", icon: "sun" };
  if (code <= 2) return { condition: "Partly Cloudy", icon: "cloud" };
  if (code <= 48) return { condition: "Cloudy", icon: "cloud" };
  if (code <= 67) return { condition: "Rainy", icon: "rain" };
  if (code <= 77) return { condition: "Snowy", icon: "snow" };
  if (code <= 82) return { condition: "Showers", icon: "rain" };
  return { condition: "Thunderstorm", icon: "rain" };
};

const WeatherIcon = ({ icon, className }: { icon: string; className: string }) => {
  if (icon === "sun") return <Sun className={className} />;
  if (icon === "rain") return <CloudRain className={className} />;
  if (icon === "snow") return <CloudSnow className={className} />;
  return <Cloud className={className} />;
};

const Index = () => {
  const { user, signOut } = useAuth();
  const navigate = useNavigate();
  const [weather, setWeather] = useState<WeatherData | null>(null);
  const [weatherLoading, setWeatherLoading] = useState(true);
  const [trips, setTrips] = useState<Trip[]>([]);
  const [tripsLoading, setTripsLoading] = useState(true);
  const [chatOpen, setChatOpen] = useState(false);

  // Fetch real-time weather
  useEffect(() => {
    if (!navigator.geolocation) {
      setWeather({ temperature: 28, condition: "Sunny", icon: "sun" });
      setWeatherLoading(false);
      return;
    }
    navigator.geolocation.getCurrentPosition(
      async (pos) => {
        try {
          const { latitude, longitude } = pos.coords;
          const res = await fetch(
            `https://api.open-meteo.com/v1/forecast?latitude=${latitude}&longitude=${longitude}&current_weather=true`
          );
          const json = await res.json();
          const cw = json.current_weather;
          const { condition, icon } = weatherCodeToCondition(cw.weathercode);
          setWeather({ temperature: Math.round(cw.temperature), condition, icon });
        } catch {
          setWeather({ temperature: 28, condition: "Sunny", icon: "sun" });
        } finally {
          setWeatherLoading(false);
        }
      },
      () => {
        setWeather({ temperature: 28, condition: "Sunny", icon: "sun" });
        setWeatherLoading(false);
      }
    );
  }, []);

  // Fetch user trips
  useEffect(() => {
    const fetchTrips = async () => {
      const { data } = await supabase
        .from("trips")
        .select("*")
        .order("created_at", { ascending: false })
        .limit(3);
      setTrips(data || []);
      setTripsLoading(false);
    };
    fetchTrips();
  }, []);

  const formatTripDate = (from: string | null, to: string | null) => {
    if (!from) return "";
    const f = new Date(from).toLocaleDateString("en-IN", { month: "short", day: "numeric" });
    const t = to ? new Date(to).toLocaleDateString("en-IN", { month: "short", day: "numeric" }) : "";
    return t ? `${f} – ${t}` : f;
  };

  return (
    <div className="min-h-screen bg-background pb-24">
      {/* Hero Section */}
      <div className="relative h-52 overflow-hidden">
        <img src={heroImage} alt="Travel" className="w-full h-full object-cover" />
        <div className="absolute inset-0 bg-gradient-to-b from-foreground/30 to-foreground/60" />
        <div className="absolute inset-0 flex flex-col justify-end p-5">
          <p className="text-primary-foreground/80 text-xs font-semibold uppercase tracking-wider">Your companion</p>
          <h1 className="text-primary-foreground text-2xl font-display font-bold leading-tight mt-1">
            Yatra Saathi
          </h1>
          <p className="text-primary-foreground/70 text-sm mt-1 font-sans">Smart travel & pilgrimage guide</p>
        </div>
        {/* Logout */}
        <button
          onClick={signOut}
          className="absolute top-4 right-4 w-8 h-8 bg-black/20 rounded-full flex items-center justify-center"
        >
          <LogOut className="w-4 h-4 text-white" />
        </button>
      </div>

      {/* Weather Bar */}
      <div className="mx-4 -mt-5 relative z-10 bg-card rounded-2xl shadow-elevated p-3 flex items-center justify-between">
        {weatherLoading ? (
          <div className="flex items-center gap-2">
            <Loader2 className="w-5 h-5 text-muted-foreground animate-spin" />
            <p className="text-xs text-muted-foreground">Fetching weather…</p>
          </div>
        ) : weather ? (
          <div className="flex items-center gap-2">
            <WeatherIcon icon={weather.icon} className={`w-5 h-5 ${weather.icon === "sun" ? "text-saffron" : "text-sky"}`} />
            <div>
              <p className="text-xs font-bold text-foreground">{weather.temperature}°C, {weather.condition}</p>
              <p className="text-[10px] text-muted-foreground">Current location weather</p>
            </div>
          </div>
        ) : null}
        <div className="flex items-center gap-2">
          <Bell className="w-4 h-4 text-muted-foreground" />
          <Users className="w-4 h-4 text-muted-foreground" />
        </div>
      </div>

      {/* Quick Actions */}
      <div className="px-4 mt-5">
        <h2 className="text-sm font-bold text-foreground font-sans mb-3">Quick Actions</h2>
        <div className="grid grid-cols-4 gap-2">
          {quickActions.map((action) => (
            <QuickActionCard key={action.label} {...action} />
          ))}
        </div>
      </div>

      {/* SOS Floating */}
      <div className="fixed bottom-20 right-4 z-40">
        <SOSButton />
      </div>

      {/* My Trips */}
      <div className="px-4 mt-6">
        <div className="flex items-center justify-between mb-3">
          <h2 className="text-sm font-bold text-foreground font-sans">My Trips</h2>
          <button
            onClick={() => navigate("/trips")}
            className="text-xs text-primary font-semibold flex items-center gap-0.5"
          >
            View All <ChevronRight className="w-3 h-3" />
          </button>
        </div>
        {tripsLoading ? (
          <div className="flex justify-center py-6">
            <Loader2 className="w-5 h-5 animate-spin text-primary" />
          </div>
        ) : trips.length === 0 ? (
          <div className="bg-card rounded-2xl shadow-card p-6 text-center">
            <MapPin className="w-8 h-8 text-muted-foreground mx-auto mb-2" />
            <p className="text-xs text-muted-foreground">No trips yet. Plan your first trip!</p>
            <button
              onClick={() => navigate("/planner")}
              className="mt-3 text-xs text-primary font-bold"
            >
              → Go to Planner
            </button>
          </div>
        ) : (
          <div className="space-y-3">
            {trips.map((trip) => (
              <TripCard
                key={trip.id}
                destination={trip.destination}
                date={formatTripDate(trip.date_from, trip.date_to)}
                travelers={trip.travelers || 1}
                image={`https://source.unsplash.com/200x200/?${encodeURIComponent(trip.destination + " India travel")}`}
                status={trip.status as "upcoming" | "completed"}
              />
            ))}
          </div>
        )}
      </div>

      {/* AI Assistant Prompt */}
      <button
        onClick={() => setChatOpen(true)}
        className="mx-4 mt-6 gradient-primary rounded-2xl p-4 shadow-soft w-[calc(100%-2rem)] text-left"
      >
        <h3 className="text-primary-foreground font-bold font-sans text-sm">AI Travel Assistant</h3>
        <p className="text-primary-foreground/80 text-xs mt-1">Ask anything about your trip — crowd info, best times, food, safety tips...</p>
        <div className="mt-3 bg-primary-foreground/20 rounded-xl px-3 py-2.5 flex items-center gap-2">
          <Compass className="w-4 h-4 text-primary-foreground/60" />
          <span className="text-xs text-primary-foreground/60">What should I do today?</span>
        </div>
      </button>

      <TravelChatSheet open={chatOpen} onOpenChange={setChatOpen} />
    </div>
  );
};

export default Index;
