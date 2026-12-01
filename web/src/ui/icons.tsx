import {
  Combine, Scissors, Minimize2, Image as ImageIcon, FileText, FileType, RotateCw, Layers, Search, Star, X, Upload,
  Download, ChevronUp, ChevronDown, File as FileIcon, Check, AlertCircle, History, Settings, Workflow, GripVertical,
  type LucideIcon,
} from "lucide-react";

const ICONS: Record<string, LucideIcon> = {
  combine: Combine, scissors: Scissors, minimize: Minimize2, image: ImageIcon, "file-text": FileText,
  "file-type": FileType, rotate: RotateCw, layers: Layers, search: Search, star: Star, x: X, upload: Upload,
  download: Download, up: ChevronUp, down: ChevronDown, file: FileIcon, check: Check, alert: AlertCircle,
  history: History, settings: Settings, workflow: Workflow, grip: GripVertical,
};

export function Icon({ name, size = 18, className }: { name: string; size?: number; className?: string }) {
  const C = ICONS[name] ?? FileIcon;
  return <C size={size} strokeWidth={1.75} className={className} aria-hidden="true" />;
}
