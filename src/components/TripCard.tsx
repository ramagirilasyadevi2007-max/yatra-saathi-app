import { MapPin, Calendar, Users } from "lucide-react";

interface TripCardProps {
  destination: string;
  date: string;
  travelers: number;
  image: string;
  status: "upcoming" | "active" | "completed";
}

const statusStyles = {
  upcoming: "bg-sky-light text-sky",
  active: "bg-emerald-light text-emerald",
  completed: "bg-muted text-muted-foreground",
};

const TripCard = ({ destination, date, travelers, image, status }: TripCardProps) => (
  <div className="flex gap-3 p-3 rounded-2xl bg-card shadow-card animate-fade-in">
    <img
      src={image}
      alt={destination}
      className="w-20 h-20 rounded-xl object-cover flex-shrink-0"
    />
    <div className="flex flex-col justify-between flex-1 min-w-0">
      <div>
        <div className="flex items-center justify-between">
          <h3 className="font-bold text-foreground truncate font-sans text-sm">{destination}</h3>
          <span className={`text-[10px] font-bold px-2 py-0.5 rounded-full ${statusStyles[status]}`}>
            {status}
          </span>
        </div>
        <div className="flex items-center gap-1 mt-1">
          <MapPin className="w-3 h-3 text-muted-foreground" />
          <span className="text-xs text-muted-foreground truncate">{destination}</span>
        </div>
      </div>
      <div className="flex items-center gap-3 mt-1">
        <div className="flex items-center gap-1">
          <Calendar className="w-3 h-3 text-muted-foreground" />
          <span className="text-[11px] text-muted-foreground">{date}</span>
        </div>
        <div className="flex items-center gap-1">
          <Users className="w-3 h-3 text-muted-foreground" />
          <span className="text-[11px] text-muted-foreground">{travelers}</span>
        </div>
      </div>
    </div>
  </div>
);

export default TripCard;
