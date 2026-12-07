import {
  BarChart3,
  BookMarked,
  BookOpen,
  CalendarCheck,
  CalendarDays,
  FileUp,
  History,
  LayoutDashboard,
  Medal,
  PieChart,
  SlidersHorizontal,
  Trophy,
  TrendingUp,
  Users,
  type LucideIcon,
} from "lucide-react";
import type { RoleCode } from "./types";

export interface NavItem {
  href: string;
  label: string;
  icon: LucideIcon;
}
export interface ExtraPage {
  pattern: RegExp;
  label: string;
  parentHref: string;
}
export interface RoleNav {
  /** Подпись под логотипом */
  caption: string;
  /** Первая часть хлебных крошек */
  crumbRoot: string;
  home: string;
  items: NavItem[];
  /** Страницы вне меню: подсвечивают пункт-родитель */
  extra: ExtraPage[];
}

export const NAV: Record<RoleCode, RoleNav> = {
  admin: {
    caption: "Администрирование",
    crumbRoot: "Администрирование",
    home: "/admin/users",
    items: [
      { href: "/admin/users", label: "Пользователи", icon: Users },
      { href: "/admin/reference", label: "Справочники", icon: BookMarked },
      { href: "/admin/curricula", label: "Учебные планы", icon: CalendarDays },
      { href: "/admin/periods", label: "Периоды", icon: CalendarCheck },
      {
        href: "/admin/weights",
        label: "Весовые коэффициенты",
        icon: SlidersHorizontal,
      },
      { href: "/admin/dashboards", label: "Дашборды", icon: PieChart },
      { href: "/admin/audit-log", label: "Журнал действий", icon: History },
    ],
    extra: [],
  },
  dean: {
    caption: "Деканат",
    crumbRoot: "Деканат",
    home: "/dean/periods",
    items: [
      { href: "/dean/periods", label: "Периоды рейтинга", icon: CalendarCheck },
      {
        href: "/dean/weights",
        label: "Утверждение весов",
        icon: SlidersHorizontal,
      },
      {
        href: "/dean/dashboard",
        label: "Дашборд факультета",
        icon: LayoutDashboard,
      },
      { href: "/dean/reports", label: "Отчёты", icon: BarChart3 },
    ],
    extra: [],
  },
  teacher: {
    caption: "Преподаватель",
    crumbRoot: "Преподаватель",
    home: "/teacher/disciplines",
    items: [
      { href: "/teacher/disciplines", label: "Мои дисциплины", icon: BookOpen },
      { href: "/teacher/import", label: "Импорт оценок", icon: FileUp },
      { href: "/teacher/rating", label: "Рейтинг по дисциплине", icon: Trophy },
    ],
    extra: [
      {
        pattern: /^\/teacher\/disciplines\/[^/]+\/grades$/,
        label: "Внесение оценок",
        parentHref: "/teacher/disciplines",
      },
    ],
  },
  student: {
    caption: "Студент",
    crumbRoot: "Студент",
    home: "/student/disciplines",
    items: [
      { href: "/student/disciplines", label: "Дисциплины", icon: BookOpen },
      { href: "/student/rating", label: "Личный рейтинг", icon: Medal },
      {
        href: "/student/dynamics",
        label: "Динамика рейтинга",
        icon: TrendingUp,
      },
    ],
    extra: [
      {
        pattern: /^\/student\/disciplines\/[^/]+$/,
        label: "Детализация по дисциплине",
        parentHref: "/student/disciplines",
      },
    ],
  },
};

export function roleHome(role: RoleCode): string {
  return NAV[role].home;
}

/** Активный пункт меню и название текущей страницы для крошек */
export function resolveNav(role: RoleCode, pathname: string) {
  const nav = NAV[role];
  const extra = nav.extra.find((e) => e.pattern.test(pathname));
  if (extra) {
    const parent = nav.items.find((i) => i.href === extra.parentHref)!;
    return {
      activeHref: parent.href,
      crumbs: [nav.crumbRoot, parent.label, extra.label],
    };
  }
  const item = nav.items.find(
    (i) => pathname === i.href || pathname.startsWith(i.href + "/"),
  );
  return {
    activeHref: item?.href ?? null,
    crumbs: [nav.crumbRoot, item?.label ?? "Страница"],
  };
}
