import {
  ArrowRight,
  Check,
  CircleHelp,
  Eye,
  EyeOff,
  Heart,
  Leaf,
  Minus,
  Moon,
  Plus,
  RefreshCw,
  Search,
  ShieldCheck,
  ShoppingBag,
  Sparkles,
  Star,
  Sun,
  Truck,
  UserRound,
  X,
} from "lucide-react";

const icons = {
  account: UserRound,
  arrow: ArrowRight,
  bag: ShoppingBag,
  check: Check,
  close: X,
  eye: Eye,
  eyeOff: EyeOff,
  heart: Heart,
  leaf: Leaf,
  minus: Minus,
  moon: Moon,
  plus: Plus,
  refresh: RefreshCw,
  search: Search,
  shield: ShieldCheck,
  sparkles: Sparkles,
  star: Star,
  sun: Sun,
  truck: Truck,
};

export default function Icon({ name, size = 20, className = "" }) {
  const IconComponent = icons[name] || CircleHelp;
  return (
    <IconComponent aria-hidden="true" className={className} size={size} strokeWidth={1.8} />
  );
}
