import { Phone } from "lucide-react";
import { useState } from "react";

const SOSButton = () => {
  const [pressed, setPressed] = useState(false);

  const handleSOS = () => {
    setPressed(true);
    setTimeout(() => setPressed(false), 3000);
  };

  return (
    <button
      onClick={handleSOS}
      className={`w-20 h-20 rounded-full gradient-safety flex items-center justify-center shadow-elevated transition-all duration-200 active:scale-90 ${
        pressed ? "animate-pulse-soft ring-4 ring-destructive/30" : ""
      }`}
    >
      <div className="flex flex-col items-center gap-0.5">
        <Phone className="w-6 h-6 text-destructive-foreground" />
        <span className="text-[10px] font-bold text-destructive-foreground">
          {pressed ? "SENT!" : "SOS"}
        </span>
      </div>
    </button>
  );
};

export default SOSButton;
