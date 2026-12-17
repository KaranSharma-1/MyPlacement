import {
  Sun,
  Moon,
  Hand,
  ChartColumn,
  User,
  Briefcase,
  FilePenLine,
  Building2,
  Plus,
  ClipboardList,
  LogOut,
  Laptop,
  Palette,
  Settings,
  Compass,
  Star,
  Rocket,
  Circle,
  GraduationCap,
  Mail,
  Lock,
  Pin,
  Hourglass,
  CircleX,
  Calendar,
  Inbox,
  BookOpen,
  Target,
  Smartphone,
  Landmark,
  Zap,
  Link,
  FileText,
  CircleCheck,
  TrendingUp,
  MapPin,
  Search,
  Banknote,
  Users,
  Timer,
  FolderOpen,
  Factory,
  Globe,
  TriangleAlert,
  Download,
  Check,
  X,
  Menu,
  Telescope
} from 'lucide-react';

// All icons in the app go through this one component (inline SVG, no emojis)
// Size follows the surrounding font-size (1em) and colour follows `currentColor`
// so existing CSS that sized the old emoji keeps working
const ICONS = {
  sun: Sun,
  moon: Moon,
  wave: Hand,
  dashboard: ChartColumn,
  user: User,
  briefcase: Briefcase,
  note: FilePenLine,
  building: Building2,
  plus: Plus,
  clipboard: ClipboardList,
  logout: LogOut,
  laptop: Laptop,
  palette: Palette,
  settings: Settings,
  compass: Compass,
  star: Star,
  rocket: Rocket,
  dot: Circle,
  'dot-green': Circle,
  'dot-red': Circle,
  graduation: GraduationCap,
  mail: Mail,
  lock: Lock,
  pin: Pin,
  hourglass: Hourglass,
  rejected: CircleX,
  calendar: Calendar,
  inbox: Inbox,
  book: BookOpen,
  target: Target,
  phone: Smartphone,
  landmark: Landmark,
  zap: Zap,
  link: Link,
  file: FileText,
  success: CircleCheck,
  trend: TrendingUp,
  location: MapPin,
  search: Search,
  money: Banknote,
  users: Users,
  timer: Timer,
  folder: FolderOpen,
  factory: Factory,
  globe: Globe,
  warning: TriangleAlert,
  download: Download,
  check: Check,
  close: X,
  menu: Menu,
  explore: Telescope
};

// Job data saved in localStorage by older versions of the app may still hold an
// emoji as the company logo. Map those to the matching icon so nothing breaks.
const LEGACY_EMOJI = {
  '💻': 'laptop',
  '🎨': 'palette',
  '⚙️': 'settings',
  '⚙': 'settings',
  '📊': 'dashboard',
  '🏢': 'building',
  '📌': 'pin',
  '💼': 'briefcase',
  '🎓': 'graduation',
  '📝': 'note'
};

const COLORED = { 'dot-green': 'var(--success, #22c55e)', 'dot-red': 'var(--danger, #ef4444)' };

export default function Icon({
  name,
  size = '1em',
  className = '',
  strokeWidth = 2,
  style,
  ...rest
}) {
  const Cmp = ICONS[name] || ICONS[LEGACY_EMOJI[name]] || Briefcase;
  const colour = COLORED[name];
  const dotProps = colour ? { fill: colour, color: colour, size: '0.6em' } : {};
  return (
    <Cmp
      size={size}
      strokeWidth={strokeWidth}
      aria-hidden="true"
      focusable="false"
      className={`icon ${className}`.trim()}
      style={{ verticalAlign: '-0.125em', flexShrink: 0, ...style }}
      {...dotProps}
      {...rest}
    />
  );
}
