// features/dashboard/components/HeroSection.jsx
import { Button } from "../../../components/ui/button";
import { Plus } from "lucide-react";
import heroImage from "../../../assets/health-hero.jpg";

export default function HeroSection({ onQuickLog }) {
  return (
    <div 
      className="relative h-48 rounded-xl overflow-hidden shadow-health"
      style={{
        backgroundImage: `linear-gradient(rgba(0, 0, 0, 0.5), rgba(0, 0, 0,0)), url(${heroImage})`,
        backgroundSize: 'cover',
        backgroundPosition: 'center'
      }}
    >
      <div className="absolute inset-0 gradient-health opacity-90"></div>
      <div className="relative h-full flex items-center justify-between p-8 text-white">
        <div>
          <h1 className="text-3xl font-bold mb-2">Good morning!</h1>
          <p className="text-lg opacity-90">
            Your health is looking great today. Keep up the excellent work!
          </p>
        </div>
        <Button 
          variant="secondary" 
          className="bg-white/20 hover:bg-white/30 border-white/30"
          onClick={onQuickLog}
        >
          <Plus className="w-4 h-4 mr-2" />
          Quick Log
        </Button>
      </div>
    </div>
  );
}