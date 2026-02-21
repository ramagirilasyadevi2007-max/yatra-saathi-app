import { useState, useEffect } from "react";
import { Hotel, MapPin, Calendar, Users, Search, Star, ArrowLeft, Loader2, AlertTriangle, Wifi, Coffee, Car } from "lucide-react";
import { useNavigate } from "react-router-dom";
import { supabase } from "@/integrations/supabase/client";
import { useToast } from "@/hooks/use-toast";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { Calendar as CalendarUI } from "@/components/ui/calendar";
import { format } from "date-fns";
import { cn } from "@/lib/utils";

interface StayOption {
  name: string;
  type: string;
  price_per_night_inr: number;
  capacity: number;
  amenities: string[];
  star_rating: number;
  scam_warning: string | null;
  description: string;
}

const amenityIcons: Record<string, React.ReactNode> = {
  "WiFi": <Wifi className="w-3 h-3" />,
  "Breakfast": <Coffee className="w-3 h-3" />,
  "Parking": <Car className="w-3 h-3" />,
};

const Stay = () => {
  const navigate = useNavigate();
  const { toast } = useToast();
  const [destination, setDestination] = useState("");
  const [checkIn, setCheckIn] = useState<Date | undefined>();
  const [checkOut, setCheckOut] = useState<Date | undefined>();
  const [guests, setGuests] = useState(2);
  const [stays, setStays] = useState<StayOption[]>([]);
  const [loading, setLoading] = useState(false);

  // Pre-fill from localStorage (set by Planner)
  useEffect(() => {
    const saved = localStorage.getItem("plannerData");
    if (saved) {
      const data = JSON.parse(saved);
      if (data.destination) setDestination(data.destination);
      if (data.dateFrom) setCheckIn(new Date(data.dateFrom));
      if (data.dateTo) setCheckOut(new Date(data.dateTo));
      if (data.travelers) setGuests(data.travelers);
    }
  }, []);

  const searchStays = async () => {
    if (!destination.trim()) {
      toast({ title: "Enter a destination", variant: "destructive" });
      return;
    }
    setLoading(true);
    try {
      const { data, error } = await supabase.functions.invoke("find-stays", {
        body: {
          destination,
          check_in: checkIn ? format(checkIn, "yyyy-MM-dd") : null,
          check_out: checkOut ? format(checkOut, "yyyy-MM-dd") : null,
          guests,
        },
      });
      if (error) throw error;
      setStays(data?.stays || []);
    } catch (e: any) {
      toast({ title: "Search failed", description: e.message, variant: "destructive" });
    } finally {
      setLoading(false);
    }
  };

  const renderStars = (n: number) =>
    Array.from({ length: 5 }, (_, i) => (
      <Star key={i} className={`w-3 h-3 ${i < n ? "text-saffron fill-saffron" : "text-muted-foreground"}`} />
    ));

  return (
    <div className="min-h-screen bg-background pb-24">
      {/* Header */}
      <div className="gradient-saffron px-5 pt-12 pb-8 rounded-b-3xl">
        <div className="flex items-center gap-3 mb-4">
          <button onClick={() => navigate(-1)} className="text-primary-foreground/80">
            <ArrowLeft className="w-5 h-5" />
          </button>
          <div>
            <h1 className="text-xl font-display font-bold text-primary-foreground">Find a Stay</h1>
            <p className="text-xs text-primary-foreground/70">Hotels, dharamshalas & guest houses</p>
          </div>
        </div>

        <div className="space-y-2">
          <div className="bg-primary-foreground/20 rounded-xl px-3 py-2.5 flex items-center gap-2">
            <MapPin className="w-4 h-4 text-primary-foreground/60 flex-shrink-0" />
            <input
              value={destination}
              onChange={(e) => setDestination(e.target.value)}
              placeholder="Destination (e.g. Varanasi)"
              className="bg-transparent border-none text-primary-foreground placeholder:text-primary-foreground/50 text-sm outline-none flex-1"
            />
          </div>

          <div className="flex gap-2">
            {/* Check-in */}
            <Popover>
              <PopoverTrigger asChild>
                <button className={cn("flex-1 bg-primary-foreground/20 rounded-xl px-3 py-2.5 flex items-center gap-2 text-left", !checkIn && "text-primary-foreground/50")}>
                  <Calendar className="w-4 h-4 text-primary-foreground/60 flex-shrink-0" />
                  <span className="text-xs text-primary-foreground/80">
                    {checkIn ? format(checkIn, "dd MMM") : "Check-in"}
                  </span>
                </button>
              </PopoverTrigger>
              <PopoverContent className="w-auto p-0" align="start">
                <CalendarUI mode="single" selected={checkIn} onSelect={setCheckIn} initialFocus className="p-3 pointer-events-auto" />
              </PopoverContent>
            </Popover>

            {/* Check-out */}
            <Popover>
              <PopoverTrigger asChild>
                <button className={cn("flex-1 bg-primary-foreground/20 rounded-xl px-3 py-2.5 flex items-center gap-2 text-left")}>
                  <Calendar className="w-4 h-4 text-primary-foreground/60 flex-shrink-0" />
                  <span className="text-xs text-primary-foreground/80">
                    {checkOut ? format(checkOut, "dd MMM") : "Check-out"}
                  </span>
                </button>
              </PopoverTrigger>
              <PopoverContent className="w-auto p-0" align="start">
                <CalendarUI mode="single" selected={checkOut} onSelect={setCheckOut} initialFocus className="p-3 pointer-events-auto" />
              </PopoverContent>
            </Popover>

            {/* Guests */}
            <div className="bg-primary-foreground/20 rounded-xl px-3 py-2.5 flex items-center gap-1">
              <button onClick={() => setGuests(Math.max(1, guests - 1))} className="text-primary-foreground/70 w-5 h-5 flex items-center justify-center text-lg">−</button>
              <span className="text-xs text-primary-foreground font-bold w-4 text-center">{guests}</span>
              <button onClick={() => setGuests(guests + 1)} className="text-primary-foreground/70 w-5 h-5 flex items-center justify-center text-lg">+</button>
            </div>
          </div>

          <button
            onClick={searchStays}
            disabled={loading}
            className="w-full bg-primary-foreground/20 hover:bg-primary-foreground/30 text-primary-foreground rounded-xl py-3 text-sm font-bold flex items-center justify-center gap-2 active:scale-95 transition-transform"
          >
            {loading ? <Loader2 className="w-4 h-4 animate-spin" /> : <Search className="w-4 h-4" />}
            {loading ? "Searching…" : "Search Accommodations"}
          </button>
        </div>
      </div>

      {/* Results */}
      <div className="px-4 mt-5 space-y-3">
        {stays.length === 0 && !loading && (
          <div className="text-center mt-10">
            <Hotel className="w-10 h-10 text-muted-foreground mx-auto mb-3" />
            <p className="text-sm font-semibold text-foreground">Search for accommodations</p>
            <p className="text-xs text-muted-foreground mt-1">Enter a destination to find stays</p>
          </div>
        )}

        {stays.map((stay, i) => (
          <div key={i} className="bg-card rounded-2xl shadow-card p-4 animate-fade-in">
            {stay.scam_warning && (
              <div className="bg-rose-light rounded-xl p-2 mb-3 flex items-start gap-2">
                <AlertTriangle className="w-3.5 h-3.5 text-rose flex-shrink-0 mt-0.5" />
                <p className="text-[10px] text-rose font-semibold">{stay.scam_warning}</p>
              </div>
            )}
            <div className="flex items-start justify-between mb-2">
              <div className="flex-1">
                <h3 className="text-sm font-bold text-foreground">{stay.name}</h3>
                <span className="text-[10px] text-muted-foreground bg-secondary px-1.5 py-0.5 rounded-full">{stay.type}</span>
              </div>
              <div className="text-right">
                <p className="text-sm font-bold text-saffron">₹{stay.price_per_night_inr.toLocaleString()}</p>
                <p className="text-[10px] text-muted-foreground">per night</p>
              </div>
            </div>
            <div className="flex items-center gap-1 mb-2">
              {renderStars(stay.star_rating)}
            </div>
            <p className="text-xs text-muted-foreground mb-2">{stay.description}</p>
            <div className="flex items-center gap-1.5 mb-2">
              <Users className="w-3 h-3 text-primary" />
              <span className="text-[10px] text-muted-foreground">Fits up to <strong>{stay.capacity}</strong> guests</span>
            </div>
            <div className="flex flex-wrap gap-1.5">
              {stay.amenities.map((a, j) => (
                <span key={j} className="flex items-center gap-1 bg-sky-light text-sky text-[10px] px-2 py-0.5 rounded-full font-semibold">
                  {amenityIcons[a] || null} {a}
                </span>
              ))}
            </div>
          </div>
        ))}
      </div>
    </div>
  );
};

export default Stay;
