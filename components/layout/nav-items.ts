import {
  Heart,
  Image as ImageIcon,
  LayoutDashboard,
  Folder,
  Settings,
  Trash2,
  Video,
  type LucideIcon,
} from "lucide-react";

export type NavItem = {
  title: string;
  href: string;
  icon: LucideIcon;
};

export const navItems: NavItem[] = [
  { title: "Dashboard", href: "/dashboard", icon: LayoutDashboard },
  { title: "Photos", href: "/photos", icon: ImageIcon },
  { title: "Videos", href: "/videos", icon: Video },
  { title: "Albums", href: "/albums", icon: Folder },
  { title: "Favorites", href: "/favorites", icon: Heart },
  { title: "Trash", href: "/trash", icon: Trash2 },
  { title: "Settings", href: "/settings", icon: Settings },
];