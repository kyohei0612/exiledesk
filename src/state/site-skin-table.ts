/**
 * site-skin-table.ts — サイトの色の皮の 12 か月の表 (shared-ui.md U-49b の表の正、12-04 決まりの機械管理の段 3)。
 * 紙の表は scripts/shared-ui-table.mjs がここから作る (node で直に読むので、ここには import を置かない。型は import type だけ)。
 * オーナー 11-03「12色で…12月から1月まで表して」「霜月とか」。g = 0.7、f = a。12 色とも文字の濃さの見張り 4.5 以上
 */
import type { Skin } from "../views/daily/skin/skin";

/** 札 + 紙に書く景色 (景色は紙だけが使う。色の出し方は Skin のまま) */
export type MonthSkin = Skin & { readonly scene: string };

const month = (id: string, ja: string, en: string, scene: string, h: number, s: number, d: number, a: number): MonthSkin => ({ id, ja, en, scene, h, s, d, g: 0.7, a, f: a });
export const MONTH_SKINS: readonly MonthSkin[] = [
  month("mutsuki", "睦月", "Mutsuki (Jan)", "初日の出、紅と金", 356, 30, 0.9, 44),
  month("kisaragi", "如月", "Kisaragi (Feb)", "雪の夜の梅", 214, 12, 0.9, 335),
  month("yayoi", "弥生", "Yayoi (Mar)", "夜桜", 340, 26, 0.9, 345),
  month("uzuki", "卯月", "Uzuki (Apr)", "若草", 95, 22, 0.9, 75),
  month("satsuki", "皐月", "Satsuki (May)", "菖蒲", 268, 28, 0.9, 280),
  month("minazuki", "水無月", "Minazuki (Jun)", "梅雨の紫陽花", 222, 34, 0.9, 232),
  month("fumizuki", "文月", "Fumizuki (Jul)", "七夕の夜空、星の金", 238, 40, 0.93, 50),
  month("hazuki", "葉月", "Hazuki (Aug)", "夏の海", 186, 40, 0.9, 176),
  month("nagatsuki", "長月", "Nagatsuki (Sep)", "月見のすすき", 40, 20, 0.88, 48),
  month("kannazuki", "神無月", "Kannazuki (Oct)", "紅葉", 16, 38, 0.9, 24),
  month("shimotsuki", "霜月", "Shimotsuki (Nov)", "霜", 198, 20, 0.88, 192),
  month("shiwasu", "師走", "Shiwasu (Dec)", "冬の墨と柊の赤", 0, 10, 0.93, 2),
];
