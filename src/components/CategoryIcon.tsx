import {
  Briefcase,
  Store,
  Laptop,
  TrendingUp,
  Gift,
  Coins,
  Utensils,
  Home,
  Zap,
  Car,
  Clapperboard,
  ShoppingBag,
  HeartPulse,
  GraduationCap,
  Plane,
  CircleEllipsis,
  HelpCircle
} from 'lucide-react';

interface CategoryIconProps {
  name: string;
  className?: string;
}

export default function CategoryIcon({ name, className = 'w-5 h-5' }: CategoryIconProps) {
  switch (name) {
    case 'Briefcase':
      return <Briefcase className={className} />;
    case 'Store':
      return <Store className={className} />;
    case 'Laptop':
      return <Laptop className={className} />;
    case 'TrendingUp':
      return <TrendingUp className={className} />;
    case 'Gift':
      return <Gift className={className} />;
    case 'Coins':
      return <Coins className={className} />;
    case 'Utensils':
      return <Utensils className={className} />;
    case 'Home':
      return <Home className={className} />;
    case 'Zap':
      return <Zap className={className} />;
    case 'Car':
      return <Car className={className} />;
    case 'Clapperboard':
      return <Clapperboard className={className} />;
    case 'ShoppingBag':
      return <ShoppingBag className={className} />;
    case 'HeartPulse':
      return <HeartPulse className={className} />;
    case 'GraduationCap':
      return <GraduationCap className={className} />;
    case 'Plane':
      return <Plane className={className} />;
    case 'CircleEllipsis':
      return <CircleEllipsis className={className} />;
    default:
      return <HelpCircle className={className} />;
  }
}
