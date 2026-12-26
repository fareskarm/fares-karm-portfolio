import {
  Activity,
  Award,
  Briefcase,
  Building2,
  ChartColumn,
  Film,
  Globe,
  GraduationCap,
  History,
  Image,
  LayoutGrid,
  Mail,
  Palette,
  PanelTop,
  Quote,
  Rocket,
  Rows3,
  Settings,
  Sparkles,
  User,
  Users,
  Wrench,
  type LucideIcon,
} from "lucide-react";
import { s, type Strings } from "./strings";

export type ScreenId = keyof Strings["nav"];

export interface NavItem {
  id: ScreenId;
  icon: LucideIcon;
  /** Has a working screen. The others show what they will do. */
  ready?: boolean;
  /** Where on the site a preview of this screen opens. */
  anchor?: string;
}

/** Every screen of the dashboard, grouped as the side menu shows them. */
export const nav: { title: string; items: NavItem[] }[] = [
  {
    title: s.groups.content,
    items: [
      { id: "hero", icon: Film, ready: true, anchor: "top" },
      { id: "projects", icon: LayoutGrid, ready: true, anchor: "work" },
      { id: "clients", icon: Building2, ready: true, anchor: "clients" },
      { id: "testimonials", icon: Quote, ready: true, anchor: "testimonials" },
      { id: "founder", icon: Rocket, ready: true, anchor: "gowaak" },
      { id: "about", icon: User, ready: true, anchor: "about" },
      { id: "experience", icon: Briefcase, ready: true, anchor: "experience" },
      { id: "skills", icon: Wrench, ready: true, anchor: "skills" },
      { id: "courses", icon: GraduationCap, ready: true, anchor: "courses" },
      { id: "awards", icon: Award, ready: true, anchor: "awards" },
      { id: "contact", icon: Mail, ready: true, anchor: "contact" },
    ],
  },
  {
    title: s.groups.site,
    items: [
      { id: "sections", icon: Rows3, ready: true },
      { id: "chrome", icon: PanelTop, ready: true },
      { id: "identity", icon: Palette, ready: true },
      { id: "effects", icon: Sparkles, ready: true },
      { id: "media", icon: Image, ready: true },
      { id: "sharing", icon: Globe, ready: true },
    ],
  },
  {
    title: s.groups.insights,
    items: [
      { id: "analytics", icon: ChartColumn, ready: true },
      { id: "tracking", icon: Activity, ready: true },
    ],
  },
  {
    title: s.groups.team,
    items: [
      { id: "members", icon: Users, ready: true },
      { id: "history", icon: History, ready: true },
      { id: "settings", icon: Settings, ready: true },
    ],
  },
];

export const screens = nav.flatMap((group) => group.items);

/** The screen the dashboard opens on. */
export const HOME: ScreenId = "projects";
