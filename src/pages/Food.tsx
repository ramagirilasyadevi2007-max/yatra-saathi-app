import { useState } from "react";
import { Utensils, MapPin, Clock, Wallet, Loader2, ArrowLeft, Star } from "lucide-react";
import { useNavigate } from "react-router-dom";
import { supabase } from "@/integrations/supabase/client";
import { useToast } from "@/hooks/use-toast";

interface FoodPlace {
  name: string;
  type: string;
  rating: number;
  price_range: string;
  timing: string;
  popular_dishes: string[];
  address: string;
  image_description: string;
}

const Food = () => {
  const navigate = useNavigate();
  const { toast } = useToast();
  const [destination, setDestination] = useState("");
  const [time, setTime] = useState("12:00");
  const [budget, setBudget] = useState("500");
  const [results, setResults] = useState<FoodPlace[]>([]);
  const [loading, setLoading] = useState(false);

  const search = async () => {
    if (!destination.trim()) { toast({ title: "Enter a destination", variant: "destructive" }); return; }
    setLoading(true);
    try {
      const { data, error } = await supabase.functions.invoke("find-food", {
        body: { destination, time, budget: Number(budget) },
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
      <div className="gradient-saffron px-5 pt-12 pb-8 rounded-b-3xl">
        <div className="flex items-center gap-3 mb-4">
          <button onClick={() => navigate(-1)} className="text-primary-foreground/80"><ArrowLeft className="w-5 h-5" /></button>
          <div>
            <h1 className="text-xl font-display font-bold text-primary-foreground">Food Discovery</h1>
            <p className="text-xs text-primary-foreground/70">Find the best local food near you</p>
          </div>
        </div>

        <div className="space-y-2">
          <div className="bg-primary-foreground/20 rounded-xl px-3 py-2.5 flex items-center gap-2">
            <MapPin className="w-4 h-4 text-primary-foreground/60 flex-shrink-0" />
            <input value={destination} onChange={e => setDestination(e.target.value)} placeholder="Where are you looking for food?" className="bg-transparent border-none text-primary-foreground placeholder:text-primary-foreground/50 text-sm outline-none flex-1" />
          </div>
          <div className="flex gap-2">
            <div className="flex-1 bg-primary-foreground/20 rounded-xl px-3 py-2.5 flex items-center gap-2">
              <Clock className="w-4 h-4 text-primary-foreground/60 flex-shrink-0" />
              <input type="time" value={time} onChange={e => setTime(e.target.value)} className="bg-transparent border-none text-primary-foreground text-xs outline-none flex-1" />
            </div>
            <div className="flex-1 bg-primary-foreground/20 rounded-xl px-3 py-2.5 flex items-center gap-2">
              <Wallet className="w-4 h-4 text-primary-foreground/60 flex-shrink-0" />
              <span className="text-primary-foreground/80 text-xs">₹</span>
              <input type="number" value={budget} onChange={e => setBudget(e.target.value)} placeholder="Budget" className="bg-transparent border-none text-primary-foreground text-xs outline-none flex-1 w-12" />
            </div>
          </div>
          <button onClick={search} disabled={loading} className="w-full bg-primary-foreground/20 hover:bg-primary-foreground/30 text-primary-foreground rounded-xl py-2.5 text-sm font-semibold flex items-center justify-center gap-2">
            {loading ? <Loader2 className="w-4 h-4 animate-spin" /> : <Utensils className="w-4 h-4" />}
            {loading ? "Finding food…" : "Discover Food"}
          </button>
        </div>
      </div>

      <div className="px-4 mt-5">
        {results.length > 0 ? (
          <div className="space-y-3">
            {results.map((r, i) => (
              <div key={i} className="bg-card rounded-2xl shadow-card overflow-hidden animate-fade-in">
                {/* Dynamic food image via Unsplash */}
                <img
                  src={`https://source.unsplash.com/400x200/?${encodeURIComponent(r.image_description || r.name + " food restaurant")}`}
                  alt={r.name}
                  className="w-full h-32 object-cover"
                  onError={(e) => { (e.target as HTMLImageElement).src = `https://images.unsplash.com/photo-1517248135467-4c7edcad34c4?w=400&q=80`; }}
                />
                <div className="p-4">
                  <div className="flex items-start justify-between">
                    <div>
                      <h3 className="text-sm font-bold text-foreground">{r.name}</h3>
                      <p className="text-[10px] text-muted-foreground">{r.type} • {r.address}</p>
                    </div>
                    <div className="flex items-center gap-1 bg-saffron-light px-2 py-0.5 rounded-full">
                      <Star className="w-3 h-3 text-saffron fill-saffron" />
                      <span className="text-[10px] font-bold text-saffron">{r.rating}</span>
                    </div>
                  </div>
                  <div className="flex gap-2 mt-2">
                    <span className="text-[10px] bg-emerald-light text-emerald font-bold px-2 py-0.5 rounded-full">{r.price_range}</span>
                    <span className="text-[10px] bg-sky-light text-sky font-bold px-2 py-0.5 rounded-full">{r.timing}</span>
                  </div>
                  <div className="flex flex-wrap gap-1 mt-2">
                    {r.popular_dishes.map((d, j) => (
                      <span key={j} className="text-[9px] bg-saffron-light text-saffron px-2 py-0.5 rounded-full">{d}</span>
                    ))}
                  </div>
                </div>
              </div>
            ))}
          </div>
        ) : !loading && (
          <div className="text-center mt-16">
            <Utensils className="w-10 h-10 text-muted-foreground mx-auto mb-3" />
            <p className="text-sm font-semibold text-foreground">Discover local food</p>
            <p className="text-xs text-muted-foreground mt-1">Enter your location, time & budget above</p>
          </div>
        )}
      </div>
    </div>
  );
};

export default Food;
