import { useState } from "react";
import { Navigation, MapPin, Car, Loader2, ArrowLeft, Clock, Route } from "lucide-react";
import { useNavigate } from "react-router-dom";
import { supabase } from "@/integrations/supabase/client";
import { useToast } from "@/hooks/use-toast";

interface RouteResult {
  route_name: string;
  distance: string;
  duration: string;
  via: string;
  road_condition: string;
  toll_info: string;
  fuel_estimate: string;
  steps: string[];
  vehicle_suitability: string;
}

const vehicleOptions = ["2-wheeler", "3-wheeler", "4-wheeler", "Bus"];

const NavigatePage = () => {
  const navigate = useNavigate();
  const { toast } = useToast();
  const [source, setSource] = useState("");
  const [dest, setDest] = useState("");
  const [vehicle, setVehicle] = useState("4-wheeler");
  const [results, setResults] = useState<RouteResult[]>([]);
  const [loading, setLoading] = useState(false);

  const search = async () => {
    if (!source.trim() || !dest.trim()) { toast({ title: "Enter both source & destination", variant: "destructive" }); return; }
    setLoading(true);
    try {
      const { data, error } = await supabase.functions.invoke("find-route", {
        body: { source, destination: dest, vehicle },
      });
      if (error) throw error;
      setResults(data?.routes || []);
    } catch (e: any) {
      toast({ title: "Route search failed", description: e.message, variant: "destructive" });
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
            <h1 className="text-xl font-display font-bold text-primary-foreground">Route Guide</h1>
            <p className="text-xs text-primary-foreground/70">AI-powered navigation assistance</p>
          </div>
        </div>

        <div className="space-y-2">
          <div className="bg-primary-foreground/20 rounded-xl px-3 py-2.5 flex items-center gap-2">
            <div className="w-2.5 h-2.5 rounded-full bg-emerald flex-shrink-0" />
            <input value={source} onChange={e => setSource(e.target.value)} placeholder="From (source)" className="bg-transparent border-none text-primary-foreground placeholder:text-primary-foreground/50 text-sm outline-none flex-1" />
          </div>
          <div className="bg-primary-foreground/20 rounded-xl px-3 py-2.5 flex items-center gap-2">
            <div className="w-2.5 h-2.5 rounded-full bg-rose flex-shrink-0" />
            <input value={dest} onChange={e => setDest(e.target.value)} placeholder="To (destination)" className="bg-transparent border-none text-primary-foreground placeholder:text-primary-foreground/50 text-sm outline-none flex-1" />
          </div>
          <div className="flex gap-2">
            {vehicleOptions.map(v => (
              <button key={v} onClick={() => setVehicle(v)} className={`flex-1 rounded-xl py-2 text-[10px] font-bold transition-all ${vehicle === v ? "bg-primary-foreground text-primary" : "bg-primary-foreground/20 text-primary-foreground/80"}`}>
                {v}
              </button>
            ))}
          </div>
          <button onClick={search} disabled={loading} className="w-full bg-primary-foreground/20 hover:bg-primary-foreground/30 text-primary-foreground rounded-xl py-2.5 text-sm font-semibold flex items-center justify-center gap-2">
            {loading ? <Loader2 className="w-4 h-4 animate-spin" /> : <Navigation className="w-4 h-4" />}
            {loading ? "Finding routes…" : "Find Routes"}
          </button>
        </div>
      </div>

      <div className="px-4 mt-5">
        {results.length > 0 ? (
          <div className="space-y-3">
            {results.map((r, i) => (
              <div key={i} className="bg-card rounded-2xl shadow-card p-4 animate-fade-in">
                <div className="flex items-start justify-between mb-2">
                  <h3 className="text-sm font-bold text-foreground">{r.route_name}</h3>
                  <span className="text-[10px] bg-emerald-light text-emerald font-bold px-2 py-0.5 rounded-full">{r.vehicle_suitability}</span>
                </div>
                <p className="text-[10px] text-muted-foreground mb-2">Via {r.via}</p>
                <div className="flex gap-3 mb-3">
                  <div className="flex items-center gap-1">
                    <Route className="w-3 h-3 text-primary" />
                    <span className="text-xs font-bold text-foreground">{r.distance}</span>
                  </div>
                  <div className="flex items-center gap-1">
                    <Clock className="w-3 h-3 text-saffron" />
                    <span className="text-xs font-bold text-foreground">{r.duration}</span>
                  </div>
                </div>
                <div className="flex flex-wrap gap-2 mb-3">
                  <span className="text-[9px] bg-sky-light text-sky px-2 py-0.5 rounded-full">{r.road_condition}</span>
                  <span className="text-[9px] bg-saffron-light text-saffron px-2 py-0.5 rounded-full">{r.toll_info}</span>
                  <span className="text-[9px] bg-emerald-light text-emerald px-2 py-0.5 rounded-full">Fuel: {r.fuel_estimate}</span>
                </div>
                <div className="bg-muted rounded-xl p-3">
                  <p className="text-[10px] font-bold text-foreground mb-1.5">Route steps:</p>
                  {r.steps.map((step, j) => (
                    <p key={j} className="text-[10px] text-muted-foreground flex items-start gap-1.5 mb-0.5">
                      <span className="text-primary font-bold">{j + 1}.</span> {step}
                    </p>
                  ))}
                </div>
              </div>
            ))}
          </div>
        ) : !loading && (
          <div className="text-center mt-16">
            <Navigation className="w-10 h-10 text-muted-foreground mx-auto mb-3" />
            <p className="text-sm font-semibold text-foreground">Get route guidance</p>
            <p className="text-xs text-muted-foreground mt-1">Enter source, destination & vehicle type above</p>
          </div>
        )}
      </div>
    </div>
  );
};

export default NavigatePage;
