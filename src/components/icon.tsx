import {
  Brain,
  ClipboardCheck,
  Code2,
  FileText,
  Globe,
  Handshake,
  Languages,
  LayoutDashboard,
  LifeBuoy,
  Megaphone,
  MessagesSquare,
  PackageCheck,
  Palette,
  PenTool,
  RefreshCcw,
  Rocket,
  Search,
  Send,
  Server,
  ShieldCheck,
  ShoppingCart,
  Smartphone,
  Sparkles,
  Zap,
  type LucideIcon,
} from "lucide-react";

const ICONS: Record<string, LucideIcon> = {
  Brain,
  ClipboardCheck,
  Code2,
  FileText,
  Globe,
  Handshake,
  Languages,
  LayoutDashboard,
  LifeBuoy,
  Megaphone,
  MessagesSquare,
  PackageCheck,
  Palette,
  PenTool,
  RefreshCcw,
  Rocket,
  Search,
  Send,
  Server,
  ShieldCheck,
  ShoppingCart,
  Smartphone,
  Sparkles,
  Zap,
};

const normalise = (name: string) => name.replace(/[^a-z0-9]/gi, "").toLowerCase();
const BY_KEY = new Map(Object.entries(ICONS).map(([k, v]) => [normalise(k), v]));

/** Renders a Lucide icon by name (as stored in the database), with a safe default. */
export function Icon({ name, className }: { name: string; className?: string }) {
  const Cmp = BY_KEY.get(normalise(name)) ?? Sparkles;
  return <Cmp className={className} aria-hidden="true" />;
}
