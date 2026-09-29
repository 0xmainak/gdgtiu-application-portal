import {
  Bot,
  Brain,
  Camera,
  Clapperboard,
  Code2,
  Cpu,
  Film,
  Handshake,
  Link2,
  Megaphone,
  Palette,
  PenTool,
  ShieldCheck,
  Smartphone,
  Sparkles,
  Video,
} from 'lucide-react';

// Matched against the domain slug, so new domains created in the admin panel still get a sensible icon
const ICONS: [RegExp, React.ComponentType<{ className?: string }>][] = [
  [/ai|ml|machine|data-sci/, Brain],
  [/web3|blockchain|crypto/, Link2],
  [/web|frontend|backend|full/, Code2],
  [/cyber|security/, ShieldCheck],
  [/dsa|algo|competitive|cp/, Cpu],
  [/android|mobile|ios|flutter|app-dev/, Smartphone],
  [/ui|ux|product-design/, PenTool],
  [/iot|robot|embedded|hardware/, Bot],
  [/photo/, Camera],
  [/editing|edit/, Film],
  [/video|film/, Video],
  [/pr|outreach|social|media|content/, Megaphone],
  [/sponsor|partner/, Handshake],
  [/design|graphic/, Palette],
  [/event/, Clapperboard],
];

export function DomainIcon({ slug, className }: { slug?: string; className?: string }) {
  const Icon = ICONS.find(([re]) => re.test(slug ?? ''))?.[1] ?? Sparkles;
  return <Icon className={className} />;
}
