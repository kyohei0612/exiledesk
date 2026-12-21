<!--
  StageAimPicker.vue — エミュレーターの「次の手で狙う」の選ぶ窓 (2026-10-09) (shared-ui U-12c)

  オーナー「狙う → 次の手で狙う に変更。押したらチェックボックスで複数狙えるように別でポップアップだして、選択しなくて単体でも進めるように。
  その方がわかり易い。そしたら次の手で狙うにはどれが一番確率高いかわかるでしょ、今ついてる MOD の状態から何が一番いいのか」。
  一覧は「このベースに付く MOD」と同じ modListFor ([[mod-list.ts]])。チェックで狙いに入れる (どの段でも = 一番下の段以上)、
  名前を押すと段の表で「T○ 以上」を選べる。押した段 (seed) は最初からチェック済みで、そのまま「確率を見る」で進める。
  決めるまでは s.aims を触らない (やめるで元のまま)。
  表は共通の ModTable (for-share、スイッチ aimTable、M-30・U-12。オーナー 10-31「このMODUIって共通だからデザイン部？」「開いたら全てがUIとして破綻してる」)。
-->
<script setup lang="ts">
import { TIER } from "../../state/for-share/tier-word";
import { tierIdOf } from "../../services/emulator/emu-engine";
import { type ListRow, type ListTier, type ModGroup, aimLabel, aimRangeText, rowHasModId, rowModIds, rowTierAtIlvl, sameModId, tierRankLabel, tierRankOf } from "../../services/craft-stage/engine";
import { fmtPct } from "../../utils/format-pct";
import { computed, onMounted, ref } from "vue";
import { AIM_MAX, craftStage as s, type AimPick } from "../../state/craft-stage";
import { scrollToTop } from "../../utils/keep-place";
import { ROUTES_MAX, routesTarget } from "../../state/web-page";
import { nextTick } from "vue";
import ModTable from "../../components/for-share/mod-list/ModTable.vue";
import ModalShell from "../../components/ui/ModalShell.vue";
import { tr } from "../../i18n/lang";

const table = ref<InstanceType<typeof ModTable> | null>(null);
const seed = s.aimPicker.value?.seed ?? null;
/** 選んでいる物 (決めるまで手元だけ) */
/** スパムシミュレーターの当たり (web-page.ts の routesTarget。どれか 1 つが付いたら止める。2 つ以上は開発版だけ ROUTES_MAX) */
const forRoutes = !!s.aimPicker.value?.routes;
/** 付いている・同じ系統を見るアイテム: スパムシミュレーターは打ち始める形 (M-60a)、無ければクラフト台のアイテム */
const listItem = s.aimPicker.value?.item ?? s.item.value;
/** 選べる数: スパムシミュレーターは ROUTES_MAX (3 つ、M-60)、次の手で狙うは AIM_MAX まで */
const MAX = forRoutes ? ROUTES_MAX : AIM_MAX;
const draft = ref<AimPick[]>(forRoutes ? (routesTarget.value ?? []).map((t) => ({ ...t, label: "" })) : [...s.aims.value].slice(0, MAX));
if (seed && !draft.value.some((a) => sameModId(a.modId, seed.modId))) draft.value = [...draft.value, seed].slice(-MAX);
else if (seed) draft.value = draft.value.map((a) => (sameModId(a.modId, seed.modId) ? seed : a));

// 狙えるのは打って付く種類 (ルーンは差すだけなので外す)
// スパムシミュレーターではルーンの特殊 MOD も狙える (嵌めて打つ。2026-10-19 オーナー「ルーン嵌めた状態でスパムシミュレーター」)
const GROUPS: ModGroup[] = forRoutes ? ["normal", "rune", "essence", "desecrated", "otherworldly"] : ["normal", "essence", "desecrated", "otherworldly"];

const idOf = (r: ListRow, t: ListTier): { modId: string; idx: number } => tierIdOf(s.data.value, r, t);
const pickedOf = (r: ListRow): AimPick | undefined => draft.value.find((a) => rowHasModId(r, a.modId));
const pickOf = (r: ListRow, t: ListTier): AimPick | null => {
  const { modId, idx } = idOf(r, t);
  return idx < 0 ? null : { modId, minTierIndex: idx, label: `${t.text} (${tierRankLabel(t.tier)})`, at: `${modId}:${t.rank}` };
};
const full = computed(() => draft.value.length >= MAX);
/** 選べない理由 (灰色の行の下に文で。スマホはホバーが無い) */
function whyNot(r: ListRow): string | null {
  if (r.on) return tr("付いている", "On item");
  if (r.blocked) return tr("同じ系統が付いている", "Same group on item");
  if (full.value && !pickedOf(r)) return tr(`${MAX} つまで`, `Max ${MAX}`);
  return null;
}
/** チェック: どの段でも (付けば当たり) = このアイテムレベルで付く一番下の段以上 */
function toggle(r: ListRow, e?: Event): void {
  const cur = pickedOf(r);
  if (cur) { draft.value = draft.value.filter((a) => a !== cur); return; }
  if (whyNot(r)) return;
  // 同じ系統をまとめた行 (スペル / ミニオン / 近接 / 投射物のスキルのレベルなど) は、どれを狙うか段の表で選んでもらう
  // (2026-10-16 アミュレットのスペルスキル +3 の確かめ: 前は並びの最後の投射物 +1 が狙いになっていた)
  if (rowModIds(r).length > 1) { table.value?.openRow(r.id); if (e?.target instanceof HTMLInputElement) { e.target.checked = false; } return; }
  const t = rowTierAtIlvl(r, s.itemLevel.value);
  const p = t ? pickOf(r, t) : null;
  if (p) draft.value = [...draft.value, p];
}
function pickTier(r: ListRow, t: ListTier): void {
  const cur = pickedOf(r);
  if (!cur && whyNot(r)) return;
  const p = pickOf(r, t);
  if (!p) return;
  draft.value = cur ? draft.value.map((a) => (a === cur ? p : a)) : [...draft.value, p];
}
const isPickedTier = (r: ListRow, t: ListTier): boolean => { const c = pickedOf(r), { modId, idx } = idOf(r, t); return !!c && sameModId(c.modId, modId) && c.minTierIndex === idx; };
const isCoveredTier = (r: ListRow, t: ListTier): boolean => { const c = pickedOf(r), { modId, idx } = idOf(r, t); return !!c && sameModId(c.modId, modId) && idx >= c.minTierIndex; };
/** 選んだ札の文。スパムシミュは当たりになる値の幅全部で (ページの狙いの札と同じ。モンキーテスト 10-23 の 6) */
function chipOf(a: AimPick): string {
  const m = forRoutes ? s.data.value?.mods.get(a.modId) : undefined;
  return m ? `${aimRangeText(m, a.minTierIndex, s.itemLevel.value)} (${rankOf(a)})` : aimLabel(s.data.value, a);
}
/** 狙いの段の札 (エンジンの tierRankLabel。T1 は「以上」を付けない) */
const rankOf = (a: AimPick): string => (s.data.value ? tierRankLabel(tierRankOf(s.data.value, a.modId, a.minTierIndex)) : "");
/** 押した段の行は開いて見える所へ */
onMounted(() => { if (seed) table.value?.jumpTo(seed.modId, null); });
/** 表の % はどの行も出やすさそのまま (付いている・骨の行も 0 にしない) */
const shareRaw = (r: ListRow): number => r.share;
const tierShareRaw = (r: ListRow, t: ListTier): string => (t.weight && r.weight ? fmtPct((r.share * t.weight) / r.weight) : "");
const rowDim = (r: ListRow): boolean => !pickedOf(r) && !!whyNot(r);
const tierDim = (_r: ListRow, t: ListTier): boolean => t.ilvl > s.itemLevel.value;

function close(): void { s.aimPicker.value = null; }
/** 0 個の間は押せない灰色のボタン (文字は足さない。emu.md M-60、オーナー 10-28「おｋ」) */
function decide(): void {
  if (!draft.value.length) return;
  if (forRoutes) { routesTarget.value = draft.value.map((a) => ({ modId: a.modId, minTierIndex: a.minTierIndex })); close(); s.modOverlay.value = false; return; }
  s.aims.value = draft.value;
  close();
  // 決めたら後ろの MOD 一覧の窓も閉じて、確率の一覧を見せる (やめる時は残す。POE2Tube 要望 ㊴)
  s.modOverlay.value = false;
  // 確率の一覧の見出し (と狙いの札) が見える所へ
  void nextTick(() => scrollToTop(document.querySelector("[data-aim-panel]")));
}
</script>

<template>
  <!-- 窓の動き (Esc・後ろを押す・×・後ろのページを止める) は ModalShell (2026-10-10 これが原点) -->
  <ModalShell :open="true" rec="aim-dialog" :title="forRoutes ? tr('スパムで狙う MOD', 'Mod to spam for') : tr('次の手で狙う', 'Target next move')" :close-title="tr('やめる', 'Cancel')" full-on-phone :width="'w-[1120px] max-w-full'" body-class="px-3 py-2" @close="close">
    <template #header>
      <span class="text-[11px] text-[var(--exile-color-text-tertiary)]">{{ draft.length }} / {{ MAX }} · {{ forRoutes ? tr("どれか 1 つ付いたら当たり", "Hit when any one rolls") : tr("全部付いて当たり", "Hit when all roll") }}</span>
    </template>
    <template #subheader>
      <p v-if="draft.length" class="mt-1 flex flex-wrap gap-1">
        <span v-for="a in draft" :key="a.modId" class="inline-flex items-center gap-1 rounded bg-[rgba(136,136,255,0.14)] py-0.5 pl-1.5 text-[12px] text-[var(--color-rarity-magic)]">{{ chipOf(a) }}<button type="button" class="g-plain grid size-7 place-items-center opacity-60 hover:opacity-100" :title="tr('外す', 'Remove')" data-ui="aim-chip-remove" @click="draft = draft.filter((x) => x !== a)">×</button></span>
      </p>
      <p v-else class="mt-1 text-[11px] text-[var(--exile-color-text-tertiary)]">{{ tr(`狙う MOD にチェック (名前を押すと${TIER}を選べる)`, "Check the mods to target (click a name to pick a tier)") }}</p>
    </template>
    <ModTable ref="table" overlay :data="s.data.value" :item="listItem" :groups="GROUPS" :share="shareRaw" :tier-share="tierShareRaw" :row-dim="rowDim" :tier-dim="tierDim" :row-on="(r) => !!pickedOf(r)" :tier-on="isPickedTier" tier-one-line>
      <template #row-lead="{ row: r }">
        <label class="flex w-8 shrink-0 cursor-pointer items-center justify-center self-stretch">
          <input type="checkbox" :checked="!!pickedOf(r)" :disabled="!pickedOf(r) && !!whyNot(r)" class="size-5 accent-amber-500" :aria-label="r.text" data-ui="aim-mod-check" @change="toggle(r, $event)" />
        </label>
      </template>
      <template #row-tag="{ row: r }">
        <span v-if="pickedOf(r)" class="shrink-0 whitespace-nowrap rounded-sm bg-amber-500/25 px-1 py-px text-[10px] font-bold leading-none text-amber-100">{{ rankOf(pickedOf(r)!) }}</span>
        <span v-else-if="whyNot(r) && !r.on" class="shrink-0 whitespace-nowrap text-[10px] leading-none">{{ whyNot(r) }}</span>
      </template>
      <!-- 幅は決めておく (T12・✓ が付いても列が動かない、1 行のまま) -->
      <template #tier-actions="{ row: r, tier: t }">
        <td class="w-[92px] py-0.5 pl-2 text-right max-md:w-[76px] max-md:shrink-0">
          <button type="button" class="tbtn w-[84px] max-md:w-[68px] max-md:!px-0" :class="isPickedTier(r, t) ? 'on' : isCoveredTier(r, t) ? '!border-amber-400/70 !text-amber-100' : ''" :disabled="!pickedOf(r) && !!whyNot(r)" data-ui="aim-tier" @click="pickTier(r, t)">{{ isCoveredTier(r, t) ? "✓ " : "" }}{{ tierRankLabel(t.tier) }}</button>
        </td>
      </template>
    </ModTable>
    <!-- 決める (下に固定。1 つだけでも進める) -->
    <template #footer>
      <button type="button" class="g-btn" data-ui="aim-cancel" @click="close">{{ tr("やめる", "Cancel") }}</button>
      <button type="button" data-rec="aim-decide" class="g-btn-red min-w-40" :class="'ml-auto'" :disabled="!draft.length" @click="decide">{{ forRoutes ? tr("比べる", "Compare") : tr("確率を見る", "See chances") }}{{ draft.length ? ` (${draft.length})` : "" }}</button>
    </template>
  </ModalShell>
</template>
