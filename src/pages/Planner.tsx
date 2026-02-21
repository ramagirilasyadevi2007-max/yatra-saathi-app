import { useState, useEffect } from "react";
import { MapPin, Calendar, Users, CloudSun, Clock, CheckSquare, Sparkles, AlertTriangle, TrendingUp, Loader2, Plus, Trash2, Pencil, Check, X, Save } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { useToast } from "@/hooks/use-toast";
import { supabase } from "@/integrations/supabase/client";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { Calendar as CalendarUI } from "@/components/ui/calendar";
import { format } from "date-fns";
import { cn } from "@/lib/utils";
import { useAuth } from "@/hooks/useAuth";

const DEFAULT_CHECKLIST = [
  "ID Proof / Aadhar Card",
  "Booking confirmation",
  "Comfortable walking shoes",
  "Water bottle & snacks",
  "Medicines & first aid",
  "Phone charger & power bank",
];

interface ChecklistItem {
  id: string;
  text: string;
  checked: boolean;
  user_id: string;
}

interface CrowdPrediction {
  crowd_level: "low" | "medium" | "high";
  crowd_percentage: number;
  wait_time_minutes: number;
  best_time: string;
  festival_alert: string | null;
  tips: string[];
  weather_summary: string;
  temperature_celsius: number;
  danger_alert: string | null;
}

const crowdColors = { low: "text-emerald", medium: "text-saffron", high: "text-destructive" };
const crowdBgColors = { low: "bg-emerald-light", medium: "bg-saffron-light", high: "bg-rose-light" };

const Planner = () => {
  const { user } = useAuth();
  const [destination, setDestination] = useState("");
  const [dateFrom, setDateFrom] = useState<Date | undefined>();
  const [dateTo, setDateTo] = useState<Date | undefined>();
  const [travelers, setTravelers] = useState(2);
  const [checklist, setChecklist] = useState<ChecklistItem[]>([]);
  const [checklistLoading, setChecklistLoading] = useState(true);
  const [newItemText, setNewItemText] = useState("");
  const [addingItem, setAddingItem] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [editText, setEditText] = useState("");
  const [prediction, setPrediction] = useState<CrowdPrediction | null>(null);
  const [loading, setLoading] = useState(false);
  const [savingTrip, setSavingTrip] = useState(false);
  const { toast } = useToast();

  // Load checklist from DB
  useEffect(() => {
    if (!user) return;
    const loadChecklist = async () => {
      const { data } = await supabase
        .from("checklist_items")
        .select("*")
        .order("created_at", { ascending: true });

      if (!data || data.length === 0) {
        // Seed defaults
        const items = DEFAULT_CHECKLIST.map((text) => ({ user_id: user.id, text, checked: false }));
        const { data: inserted } = await supabase.from("checklist_items").insert(items).select();
        setChecklist(inserted || []);
      } else {
        setChecklist(data);
      }
      setChecklistLoading(false);
    };
    loadChecklist();
  }, [user]);

  // Save planner data to localStorage for Stay page
  useEffect(() => {
    localStorage.setItem("plannerData", JSON.stringify({
      destination,
      dateFrom: dateFrom?.toISOString(),
      dateTo: dateTo?.toISOString(),
      travelers,
    }));
  }, [destination, dateFrom, dateTo, travelers]);

  const toggleItem = async (item: ChecklistItem) => {
    const updated = { ...item, checked: !item.checked };
    setChecklist((prev) => prev.map((i) => i.id === item.id ? updated : i));
    await supabase.from("checklist_items").update({ checked: updated.checked }).eq("id", item.id);
  };

  const addItem = async () => {
    if (!newItemText.trim() || !user) return;
    const { data } = await supabase
      .from("checklist_items")
      .insert({ user_id: user.id, text: newItemText.trim(), checked: false })
      .select()
      .single();
    if (data) setChecklist((prev) => [...prev, data]);
    setNewItemText("");
    setAddingItem(false);
  };

  const deleteItem = async (id: string) => {
    setChecklist((prev) => prev.filter((i) => i.id !== id));
    await supabase.from("checklist_items").delete().eq("id", id);
  };

  const startEdit = (item: ChecklistItem) => {
    setEditingId(item.id);
    setEditText(item.text);
  };

  const saveEdit = async (id: string) => {
    if (!editText.trim()) return;
    setChecklist((prev) => prev.map((i) => i.id === id ? { ...i, text: editText } : i));
    await supabase.from("checklist_items").update({ text: editText }).eq("id", id);
    setEditingId(null);
  };

  const getPrediction = async () => {
    if (!destination.trim()) {
      toast({ title: "Enter a destination", variant: "destructive" });
      return;
    }
    setLoading(true);
    try {
      const { data, error } = await supabase.functions.invoke("crowd-predict", {
        body: {
          destination,
          date: dateFrom ? format(dateFrom, "yyyy-MM-dd") : new Date().toISOString().split("T")[0],
          travelers,
        },
      });
      if (error) throw error;
      setPrediction(data as CrowdPrediction);
    } catch (e: any) {
      if (e.message?.includes("429")) {
        toast({ title: "Rate limit reached", description: "Please wait a moment and try again.", variant: "destructive" });
      } else {
        toast({ title: "Prediction failed", description: e.message, variant: "destructive" });
      }
    } finally {
      setLoading(false);
    }
  };

  const saveTrip = async () => {
    if (!user || !destination.trim()) return;
    setSavingTrip(true);
    try {
      await supabase.from("trips").insert({
        user_id: user.id,
        destination,
        date_from: dateFrom ? format(dateFrom, "yyyy-MM-dd") : null,
        date_to: dateTo ? format(dateTo, "yyyy-MM-dd") : null,
        travelers,
        status: "upcoming",
      });
      toast({ title: "Trip saved! 🎉", description: `${destination} added to My Trips.` });
    } catch (e: any) {
      toast({ title: "Failed to save trip", description: e.message, variant: "destructive" });
    } finally {
      setSavingTrip(false);
    }
  };

  return (
    <div className="min-h-screen bg-background pb-24">
      {/* Header */}
      <div className="gradient-primary px-5 pt-12 pb-8 rounded-b-3xl">
        <h1 className="text-primary-foreground text-xl font-display font-bold">Plan Your Trip</h1>
        <p className="text-primary-foreground/70 text-xs mt-1">AI-powered itinerary & crowd prediction</p>

        <div className="mt-4 space-y-2">
          {/* Destination */}
          <div className="bg-primary-foreground/20 rounded-xl px-3 py-2.5 flex items-center gap-2">
            <MapPin className="w-4 h-4 text-primary-foreground/60 flex-shrink-0" />
            <input
              value={destination}
              onChange={(e) => setDestination(e.target.value)}
              onKeyDown={(e) => e.key === "Enter" && getPrediction()}
              placeholder="Where are you going?"
              className="bg-transparent border-none text-primary-foreground placeholder:text-primary-foreground/50 text-sm outline-none flex-1"
            />
          </div>

          {/* Dates */}
          <div className="flex gap-2">
            <Popover>
              <PopoverTrigger asChild>
                <button className={cn("flex-1 bg-primary-foreground/20 rounded-xl px-3 py-2.5 flex items-center gap-2 text-left")}>
                  <Calendar className="w-4 h-4 text-primary-foreground/60 flex-shrink-0" />
                  <span className="text-xs text-primary-foreground/80">
                    {dateFrom ? format(dateFrom, "dd MMM") : "From date"}
                  </span>
                </button>
              </PopoverTrigger>
              <PopoverContent className="w-auto p-0" align="start">
                <CalendarUI mode="single" selected={dateFrom} onSelect={setDateFrom} initialFocus className="p-3 pointer-events-auto" />
              </PopoverContent>
            </Popover>

            <Popover>
              <PopoverTrigger asChild>
                <button className={cn("flex-1 bg-primary-foreground/20 rounded-xl px-3 py-2.5 flex items-center gap-2 text-left")}>
                  <Calendar className="w-4 h-4 text-primary-foreground/60 flex-shrink-0" />
                  <span className="text-xs text-primary-foreground/80">
                    {dateTo ? format(dateTo, "dd MMM") : "To date"}
                  </span>
                </button>
              </PopoverTrigger>
              <PopoverContent className="w-auto p-0" align="start">
                <CalendarUI mode="single" selected={dateTo} onSelect={setDateTo} initialFocus className="p-3 pointer-events-auto" />
              </PopoverContent>
            </Popover>

            {/* Traveler count */}
            <div className="bg-primary-foreground/20 rounded-xl px-3 py-2.5 flex items-center gap-1.5">
              <Users className="w-4 h-4 text-primary-foreground/60" />
              <button onClick={() => setTravelers(Math.max(1, travelers - 1))} className="text-primary-foreground/70 text-lg leading-none">−</button>
              <span className="text-xs text-primary-foreground font-bold w-4 text-center">{travelers}</span>
              <button onClick={() => setTravelers(travelers + 1)} className="text-primary-foreground/70 text-lg leading-none">+</button>
            </div>
          </div>

          <Button
            onClick={getPrediction}
            disabled={loading}
            className="w-full bg-primary-foreground/20 hover:bg-primary-foreground/30 text-primary-foreground rounded-xl h-10 text-sm font-semibold gap-2"
          >
            {loading ? <Loader2 className="w-4 h-4 animate-spin" /> : <Sparkles className="w-4 h-4" />}
            {loading ? "Predicting…" : "AI Crowd Prediction"}
          </Button>
        </div>
      </div>

      {/* AI Prediction Results */}
      {prediction && (
        <div className="px-4 mt-5 space-y-3 animate-fade-in">
          {prediction.danger_alert && (
            <div className="bg-rose-light border border-destructive/20 rounded-2xl p-4 flex items-start gap-3">
              <AlertTriangle className="w-5 h-5 text-destructive flex-shrink-0 mt-0.5" />
              <div>
                <span className="text-xs font-bold text-destructive">⚠ Safety Alert</span>
                <p className="text-xs text-foreground mt-0.5">{prediction.danger_alert}</p>
              </div>
            </div>
          )}
          {prediction.festival_alert && (
            <div className="bg-saffron-light border border-saffron/20 rounded-2xl p-4 flex items-start gap-3">
              <Sparkles className="w-5 h-5 text-saffron flex-shrink-0 mt-0.5" />
              <div>
                <span className="text-xs font-bold text-saffron">🎉 Festival Alert</span>
                <p className="text-xs text-foreground mt-0.5">{prediction.festival_alert}</p>
              </div>
            </div>
          )}
          <div className="grid grid-cols-2 gap-3">
            <div className="bg-card rounded-2xl shadow-card p-4">
              <div className="flex items-center gap-2 mb-2">
                <TrendingUp className={`w-4 h-4 ${crowdColors[prediction.crowd_level]}`} />
                <span className="text-xs font-bold text-foreground">Crowd Level</span>
              </div>
              <div className="flex items-center gap-2">
                <div className={`w-3 h-3 rounded-full ${crowdBgColors[prediction.crowd_level]} animate-pulse`} />
                <span className={`text-sm font-bold capitalize ${crowdColors[prediction.crowd_level]}`}>{prediction.crowd_level}</span>
                <span className="text-[10px] text-muted-foreground">({prediction.crowd_percentage}%)</span>
              </div>
              <p className="text-[10px] text-muted-foreground mt-1">Wait: ~{prediction.wait_time_minutes} min</p>
            </div>
            <div className="bg-card rounded-2xl shadow-card p-4">
              <div className="flex items-center gap-2 mb-2">
                <CloudSun className="w-4 h-4 text-saffron" />
                <span className="text-xs font-bold text-foreground">Weather</span>
              </div>
              <p className="text-lg font-bold text-foreground">{prediction.temperature_celsius}°C</p>
              <p className="text-[10px] text-muted-foreground">{prediction.weather_summary}</p>
            </div>
          </div>
          <div className="bg-saffron-light rounded-2xl p-4">
            <div className="flex items-center gap-2 mb-1">
              <Clock className="w-4 h-4 text-saffron" />
              <span className="text-xs font-bold text-foreground">Best Visiting Time</span>
            </div>
            <p className="text-sm font-bold text-saffron">{prediction.best_time}</p>
          </div>
          {prediction.tips?.length > 0 && (
            <div className="bg-sky-light rounded-2xl p-4">
              <div className="flex items-center gap-2 mb-2">
                <Sparkles className="w-4 h-4 text-sky" />
                <span className="text-xs font-bold text-foreground">AI Tips</span>
              </div>
              <ul className="space-y-1.5">
                {prediction.tips.map((tip, i) => (
                  <li key={i} className="text-xs text-foreground flex items-start gap-2">
                    <span className="text-sky mt-0.5">•</span>{tip}
                  </li>
                ))}
              </ul>
            </div>
          )}
          {/* Save Trip Button */}
          <button
            onClick={saveTrip}
            disabled={savingTrip}
            className="w-full gradient-primary text-primary-foreground rounded-xl py-3 text-sm font-bold flex items-center justify-center gap-2 shadow-soft active:scale-95 transition-transform"
          >
            {savingTrip ? <Loader2 className="w-4 h-4 animate-spin" /> : <Save className="w-4 h-4" />}
            {savingTrip ? "Saving…" : "Save This Trip"}
          </button>
        </div>
      )}

      {/* Static fallback */}
      {!prediction && (
        <div className="px-4 mt-5 grid grid-cols-2 gap-3">
          <div className="bg-card rounded-2xl shadow-card p-4">
            <div className="flex items-center gap-2 mb-2">
              <Users className="w-4 h-4 text-emerald" />
              <span className="text-xs font-bold text-foreground">Crowd Level</span>
            </div>
            <p className="text-[10px] text-muted-foreground">Enter destination to predict</p>
          </div>
          <div className="bg-card rounded-2xl shadow-card p-4">
            <div className="flex items-center gap-2 mb-2">
              <CloudSun className="w-4 h-4 text-saffron" />
              <span className="text-xs font-bold text-foreground">Weather</span>
            </div>
            <p className="text-[10px] text-muted-foreground">Enter destination</p>
          </div>
        </div>
      )}

      {/* Packing Checklist */}
      <div className="px-4 mt-5">
        <div className="flex items-center justify-between mb-3">
          <h2 className="text-sm font-bold text-foreground font-sans flex items-center gap-1.5">
            <CheckSquare className="w-4 h-4 text-primary" /> Packing Checklist
          </h2>
          <div className="flex items-center gap-2">
            <span className="text-[10px] text-muted-foreground">
              {checklist.filter((i) => i.checked).length}/{checklist.length}
            </span>
            <button
              onClick={() => setAddingItem(true)}
              className="w-6 h-6 gradient-primary rounded-full flex items-center justify-center shadow-soft"
            >
              <Plus className="w-3.5 h-3.5 text-primary-foreground" />
            </button>
          </div>
        </div>

        {/* Add item input */}
        {addingItem && (
          <div className="flex gap-2 mb-2">
            <input
              autoFocus
              value={newItemText}
              onChange={(e) => setNewItemText(e.target.value)}
              onKeyDown={(e) => e.key === "Enter" && addItem()}
              placeholder="New item..."
              className="flex-1 bg-card border border-border rounded-xl px-3 py-2 text-sm outline-none focus:ring-2 focus:ring-primary/30"
            />
            <button onClick={addItem} className="w-9 h-9 bg-emerald-light rounded-xl flex items-center justify-center">
              <Check className="w-4 h-4 text-emerald" />
            </button>
            <button onClick={() => setAddingItem(false)} className="w-9 h-9 bg-rose-light rounded-xl flex items-center justify-center">
              <X className="w-4 h-4 text-rose" />
            </button>
          </div>
        )}

        {checklistLoading ? (
          <div className="flex justify-center py-4">
            <Loader2 className="w-5 h-5 animate-spin text-primary" />
          </div>
        ) : (
          <div className="space-y-2">
            {checklist.map((item) => (
              <div
                key={item.id}
                className={`flex items-center gap-3 p-3 rounded-xl transition-all ${item.checked ? "bg-emerald-light" : "bg-card shadow-card"}`}
              >
                <button onClick={() => toggleItem(item)} className="flex-shrink-0">
                  <div className={`w-5 h-5 rounded-md border-2 flex items-center justify-center transition-colors ${item.checked ? "bg-emerald border-emerald" : "border-border"}`}>
                    {item.checked && <Check className="w-3 h-3 text-white" />}
                  </div>
                </button>

                {editingId === item.id ? (
                  <div className="flex-1 flex gap-1.5">
                    <input
                      autoFocus
                      value={editText}
                      onChange={(e) => setEditText(e.target.value)}
                      onKeyDown={(e) => e.key === "Enter" && saveEdit(item.id)}
                      className="flex-1 bg-background border border-border rounded-lg px-2 py-1 text-sm outline-none"
                    />
                    <button onClick={() => saveEdit(item.id)} className="text-emerald"><Check className="w-4 h-4" /></button>
                    <button onClick={() => setEditingId(null)} className="text-rose"><X className="w-4 h-4" /></button>
                  </div>
                ) : (
                  <span
                    onClick={() => startEdit(item)}
                    className={`flex-1 text-sm cursor-pointer ${item.checked ? "line-through text-muted-foreground" : "text-foreground"}`}
                  >
                    {item.text}
                  </span>
                )}

                <button onClick={() => deleteItem(item.id)} className="flex-shrink-0 text-muted-foreground hover:text-destructive transition-colors">
                  <Trash2 className="w-3.5 h-3.5" />
                </button>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
};

export default Planner;
