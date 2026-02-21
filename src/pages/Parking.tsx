import { useState } from "react";
import { Car, MapPin, Calendar, Clock, Loader2, ArrowLeft, CircleParking } from "lucide-react";
import { useNavigate } from "react-router-dom";
import { supabase } from "@/integrations/supabase/client";
import { useToast } from "@/hooks/use-toast";

interface ParkingResult {
  name: string;
  address: string;
  capacity: string;
  availability: string;
  price: string;
  vehicle_types: string[];
  distance: string;
}

const vehicleOptions = ["2-wheeler", "3-wheeler", "4-wheeler", "Bus"];

const Parking = () => {
  const navigate = useNavigate();
  const { toast } = useToast();
  const [destination, setDestination] = useState("");
  const [date, setDate] = useState(new Date().toISOString().split("T")[0]);
  const [time, setTime] = useState("10:00");
  const [vehicle, setVehicle] = useState("4-wheeler");
  const [results, setResults] = useState<ParkingResult[]>([]);
  const [loading, setLoading] = useState(false);

  const search = async () => {
    if (!destination.trim()) { toast({ title: "Enter a destination", variant: "destructive" }); return; }
    setLoading(true);
    try {
      const { data, error } = await supabase.functions.invoke("find-parking", {
        body: { destination, date, time, vehicle },
      });
      if (error) throw error;
      setResults(data?.results || []);
    } catch (e: any) {
      toast({ title: "Search failed", description: e.message, variant: "destructive" });
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-background pb-24">
      <div className="gradient-primary px-5 pt-12 pb-8 rounded-b-3xl">
        <div className="flex items-center gap-3 mb-4">
          <button onClick={() => navigate(-1)} className="text-primary-foreground/80"><ArrowLeft className="w-5 h-5" /></button>
          <div>
            <h1 className="text-xl font-display font-bold text-primary-foreground">Parking Finder</h1>
            <p className="text-xs text-primary-foreground/70">Real-time parking availability</p>
          </div>
        </div>

        <div className="space-y-2">
          <div className="bg-primary-foreground/20 rounded-xl px-3 py-2.5 flex items-center gap-2">
            <MapPin className="w-4 h-4 text-primary-foreground/60 flex-shrink-0" />
            <input value={destination} onChange={e => setDestination(e.target.value)} placeholder="Where do you need parking?" className="bg-transparent border-none text-primary-foreground placeholder:text-primary-foreground/50 text-sm outline-none flex-1" />
          </div>
          <div className="flex gap-2">
            <div className="flex-1 bg-primary-foreground/20 rounded-xl px-3 py-2.5 flex items-center gap-2">
              <Calendar className="w-4 h-4 text-primary-foreground/60 flex-shrink-0" />
              <input type="date" value={date} onChange={e => setDate(e.target.value)} className="bg-transparent border-none text-primary-foreground text-xs outline-none flex-1" />
            </div>
            <div className="flex-1 bg-primary-foreground/20 rounded-xl px-3 py-2.5 flex items-center gap-2">
              <Clock className="w-4 h-4 text-primary-foreground/60 flex-shrink-0" />
              <input type="time" value={time} onChange={e => setTime(e.target.value)} className="bg-transparent border-none text-primary-foreground text-xs outline-none flex-1" />
            </div>
          </div>
          <div className="flex gap-2">
            {vehicleOptions.map(v => (
              <button key={v} onClick={() => setVehicle(v)} className={`flex-1 rounded-xl py-2 text-[10px] font-bold transition-all ${vehicle === v ? "bg-primary-foreground text-primary" : "bg-primary-foreground/20 text-primary-foreground/80"}`}>
                {v}
              </button>
            ))}
          </div>
          <button onClick={search} disabled={loading} className="w-full bg-primary-foreground/20 hover:bg-primary-foreground/30 text-primary-foreground rounded-xl py-2.5 text-sm font-semibold flex items-center justify-center gap-2">
            {loading ? <Loader2 className="w-4 h-4 animate-spin" /> : <Car className="w-4 h-4" />}
            {loading ? "Searching…" : "Find Parking"}
          </button>
        </div>
      </div>

      <div className="px-4 mt-5">
        {results.length > 0 ? (
          <div className="space-y-3">
            {results.map((r, i) => (
              <div key={i} className="bg-card rounded-2xl shadow-card p-4 animate-fade-in">
                <div className="flex items-start gap-3">
                  <div className="w-10 h-10 rounded-xl bg-sky-light flex items-center justify-center flex-shrink-0">
                    <CircleParking className="w-5 h-5 text-sky" />
                  </div>
                  <div className="flex-1">
                    <h3 className="text-sm font-bold text-foreground">{r.name}</h3>
                    <p className="text-[10px] text-muted-foreground mt-0.5">{r.address}</p>
                    <div className="flex flex-wrap gap-2 mt-2">
                      <span className="text-[10px] bg-emerald-light text-emerald font-bold px-2 py-0.5 rounded-full">{r.availability}</span>
                      <span className="text-[10px] bg-saffron-light text-saffron font-bold px-2 py-0.5 rounded-full">₹{r.price}</span>
                      <span className="text-[10px] bg-sky-light text-sky font-bold px-2 py-0.5 rounded-full">{r.capacity}</span>
                    </div>
                    <div className="flex flex-wrap gap-1 mt-1.5">
                      {r.vehicle_types.map((vt, j) => (
                        <span key={j} className="text-[9px] bg-muted text-muted-foreground px-1.5 py-0.5 rounded">{vt}</span>
                      ))}
                    </div>
                    <p className="text-[10px] text-muted-foreground mt-1">{r.distance} away</p>
                  </div>
                </div>
              </div>
            ))}
          </div>
        ) : !loading && (
          <div className="text-center mt-16">
            <Car className="w-10 h-10 text-muted-foreground mx-auto mb-3" />
            <p className="text-sm font-semibold text-foreground">Find parking spots</p>
            <p className="text-xs text-muted-foreground mt-1">Enter your destination and vehicle type above</p>
          </div>
        )}
      </div>
    </div>
  );
};

export default Parking;
