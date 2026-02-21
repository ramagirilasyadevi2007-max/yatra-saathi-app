import { useEffect, useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import { MapPin, Calendar, Users, ArrowLeft, Loader2 } from "lucide-react";
import { useNavigate } from "react-router-dom";

interface Trip {
  id: string;
  destination: string;
  date_from: string | null;
  date_to: string | null;
  travelers: number | null;
  status: string;
  created_at: string;
}

const AllTrips = () => {
  const [trips, setTrips] = useState<Trip[]>([]);
  const [loading, setLoading] = useState(true);
  const navigate = useNavigate();

  useEffect(() => {
    const fetchTrips = async () => {
      const { data } = await supabase
        .from("trips")
        .select("*")
        .order("created_at", { ascending: false });
      setTrips(data || []);
      setLoading(false);
    };
    fetchTrips();
  }, []);

  const formatDate = (d: string | null) => {
    if (!d) return "";
    return new Date(d).toLocaleDateString("en-IN", { day: "numeric", month: "short", year: "numeric" });
  };

  return (
    <div className="min-h-screen bg-background pb-24">
      <div className="gradient-primary px-5 pt-12 pb-6 rounded-b-3xl flex items-center gap-3">
        <button onClick={() => navigate(-1)} className="text-primary-foreground/80">
          <ArrowLeft className="w-5 h-5" />
        </button>
        <div>
          <h1 className="text-xl font-display font-bold text-primary-foreground">My Trips</h1>
          <p className="text-xs text-primary-foreground/70">All your saved journeys</p>
        </div>
      </div>

      <div className="px-4 mt-5">
        {loading ? (
          <div className="flex justify-center mt-10">
            <Loader2 className="w-6 h-6 animate-spin text-primary" />
          </div>
        ) : trips.length === 0 ? (
          <div className="text-center mt-16">
            <MapPin className="w-10 h-10 text-muted-foreground mx-auto mb-3" />
            <p className="text-sm font-semibold text-foreground">No trips yet</p>
            <p className="text-xs text-muted-foreground mt-1">Plan a trip in the Planner to see it here</p>
          </div>
        ) : (
          <div className="space-y-3">
            {trips.map((trip) => (
              <div key={trip.id} className="bg-card rounded-2xl shadow-card overflow-hidden animate-fade-in">
                <img
                  src={`https://source.unsplash.com/400x150/?${encodeURIComponent(trip.destination + " India travel")}`}
                  alt={trip.destination}
                  className="w-full h-28 object-cover"
                  onError={(e) => { (e.target as HTMLImageElement).src = "https://images.unsplash.com/photo-1585116938581-dfe7b3e934da?w=400&q=80"; }}
                />
                <div className="flex items-start justify-between">
                  <div className="flex-1">
                    <div className="flex items-center gap-1.5 mb-1">
                      <MapPin className="w-3.5 h-3.5 text-primary" />
                      <h3 className="text-sm font-bold text-foreground">{trip.destination}</h3>
                    </div>
                    {(trip.date_from || trip.date_to) && (
                      <div className="flex items-center gap-1.5 mb-1">
                        <Calendar className="w-3 h-3 text-muted-foreground" />
                        <span className="text-xs text-muted-foreground">
                          {formatDate(trip.date_from)} {trip.date_to ? `– ${formatDate(trip.date_to)}` : ""}
                        </span>
                      </div>
                    )}
                    {trip.travelers && (
                      <div className="flex items-center gap-1.5">
                        <Users className="w-3 h-3 text-muted-foreground" />
                        <span className="text-xs text-muted-foreground">{trip.travelers} traveler{trip.travelers > 1 ? "s" : ""}</span>
                      </div>
                    )}
                  </div>
                  <span className={`text-[10px] font-bold px-2 py-1 rounded-full ${
                    trip.status === "upcoming" ? "bg-sky-light text-sky" : "bg-emerald-light text-emerald"
                  }`}>
                    {trip.status}
                  </span>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
};

export default AllTrips;
