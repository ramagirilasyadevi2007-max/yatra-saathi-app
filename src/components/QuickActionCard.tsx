import { LucideIcon } from "lucide-react";
import { Link } from "react-router-dom";

interface QuickActionCardProps {
  icon: LucideIcon;
  label: string;
  to: string;
  colorClass: string;
  bgClass: string;
}

const QuickActionCard = ({ icon: Icon, label, to, colorClass, bgClass }: QuickActionCardProps) => (
  <Link
    to={to}
    className="flex flex-col items-center gap-2 p-4 rounded-2xl bg-card shadow-card hover:shadow-elevated transition-all duration-200 active:scale-95"
  >
    <div className={`w-12 h-12 rounded-2xl flex items-center justify-center ${bgClass}`}>
      <Icon className={`w-6 h-6 ${colorClass}`} />
    </div>
    <span className="text-xs font-semibold text-foreground text-center leading-tight">{label}</span>
  </Link>
);

export default QuickActionCard;
