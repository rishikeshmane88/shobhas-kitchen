import { formatHumanDate } from "@/features/autopilot-playbook/engine";
import type {
  OperationalBranch,
  ResolvedDayMenu,
} from "@/features/calendar-panchang/engine";
import { MEAL_SLOTS, type MealSlot } from "@/features/dishes/schema";

const SLOT_TITLES: Record<MealSlot, { emoji: string; label: string }> = {
  morning: { emoji: "☀️", label: "Morning Nashta" },
  afternoon: { emoji: "🍛", label: "Afternoon Lunch" },
  night: { emoji: "🌙", label: "Night Dinner" },
};

export function formatDailyMenuWhatsAppText(params: {
  date: string;
  branch: OperationalBranch;
  resolvedMenu: ResolvedDayMenu;
}): string {
  const { date, branch, resolvedMenu } = params;
  const branchHeader =
    branch === "SHOP_69"
      ? "🌿 *Shobha's Kitchen — Shop 69 (Pure Veg)*"
      : "🔥 *Shobha's Kitchen — Shop 118 (Veg & Non-Veg)*";

  const lines: string[] = [branchHeader, `📅 ${formatHumanDate(date)}`];

  if (resolvedMenu.panchang) {
    lines.push(
      `🙏 *${resolvedMenu.panchang.name_en}* (${resolvedMenu.panchang.name_mr})`,
    );
  }

  let totalDishes = 0;
  for (const slot of MEAL_SLOTS) {
    const active = resolvedMenu.slots[slot].filter(
      (entry) =>
        !entry.lockedByPanchang &&
        !(branch === "SHOP_69" && entry.dish.diet_type === "non_veg"),
    );
    if (active.length === 0) continue;
    totalDishes += active.length;
    lines.push("", `${SLOT_TITLES[slot].emoji} *${SLOT_TITLES[slot].label}*`);
    for (const entry of active) {
      const tag =
        entry.dish.diet_type === "upvas"
          ? " [Upvas]"
          : entry.dish.diet_type === "non_veg"
            ? " [Non-Veg]"
            : "";
      const local = entry.dish.name_local ? ` · ${entry.dish.name_local}` : "";
      lines.push(`• ${entry.dish.name_en}${local}${tag}`);
    }
  }

  if (totalDishes === 0) {
    lines.push(
      "",
      "Menu is being finalized. Call counter for today's specials!",
    );
  }

  lines.push("", "✨ Fresh homestyle meals · Parcel & Dine-in ready!");
  return lines.join("\n");
}

function drawRoundedRect(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  r: number,
) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.lineTo(x + w - r, y);
  ctx.quadraticCurveTo(x + w, y, x + w, y + r);
  ctx.lineTo(x + w, y + h - r);
  ctx.quadraticCurveTo(x + w, y + h, x + w - r, y + h);
  ctx.lineTo(x + r, y + h);
  ctx.quadraticCurveTo(x, y + h, x, y + h - r);
  ctx.lineTo(x, y + r);
  ctx.quadraticCurveTo(x, y, x + r, y);
  ctx.closePath();
}

function wrapTextLines(
  ctx: CanvasRenderingContext2D,
  text: string,
  maxWidth: number,
): string[] {
  const words = text.split(/\s+/);
  const lines: string[] = [];
  let current = "";

  for (const word of words) {
    const candidate = current ? `${current} ${word}` : word;
    if (ctx.measureText(candidate).width <= maxWidth) {
      current = candidate;
    } else {
      if (current) lines.push(current);
      current = word;
    }
  }
  if (current) lines.push(current);
  return lines.length > 0 ? lines : [text];
}

export async function renderDailyMenuStatusPng(params: {
  date: string;
  branch: OperationalBranch;
  resolvedMenu: ResolvedDayMenu;
}): Promise<{ dataUrl: string; blob: Blob; fileName: string }> {
  const { date, branch, resolvedMenu } = params;
  const WIDTH = 1080;
  const HEIGHT = 1920;

  const canvas = document.createElement("canvas");
  canvas.width = WIDTH;
  canvas.height = HEIGHT;

  const ctx = canvas.getContext("2d");
  if (!ctx) {
    throw new Error("Could not create 2D canvas context.");
  }

  const isPureVeg = branch === "SHOP_69";
  const accentColor = isPureVeg ? "#1F4D3A" : "#8C3B2B";
  const secondaryAccent = "#C86D3B";

  const serifFont =
    '"Fraunces", "Georgia", "Noto Sans Devanagari", serif';
  const sansFont =
    '"Plus Jakarta Sans", "Noto Sans Devanagari", "Nirmala UI", system-ui, sans-serif';

  // Warm Alabaster Outer Canvas
  ctx.fillStyle = "#F7F5F0";
  ctx.fillRect(0, 0, WIDTH, HEIGHT);

  // Outer editorial hairline border frame
  const outerPad = 44;
  drawRoundedRect(
    ctx,
    outerPad,
    outerPad,
    WIDTH - outerPad * 2,
    HEIGHT - outerPad * 2,
    40,
  );
  ctx.fillStyle = "#FFFFFF";
  ctx.fill();
  ctx.strokeStyle = "#E6E0D4";
  ctx.lineWidth = 3;
  ctx.stroke();

  // Inner fine border
  const innerPad = 68;
  drawRoundedRect(
    ctx,
    innerPad,
    innerPad,
    WIDTH - innerPad * 2,
    HEIGHT - innerPad * 2,
    28,
  );
  ctx.strokeStyle = "#F0ECE3";
  ctx.lineWidth = 2;
  ctx.stroke();

  // Top Accent Line
  drawRoundedRect(ctx, innerPad + 140, innerPad + 44, WIDTH - (innerPad + 140) * 2, 6, 3);
  ctx.fillStyle = accentColor;
  ctx.fill();

  // Masthead
  let y = innerPad + 110;
  ctx.textAlign = "center";
  ctx.fillStyle = secondaryAccent;
  ctx.font = `600 24px ${sansFont}`;
  ctx.fillText("TODAY'S KITCHEN MENU", WIDTH / 2, y);

  y += 82;
  ctx.fillStyle = "#1C1917";
  ctx.font = `600 72px ${serifFont}`;
  ctx.fillText("Shobha's Kitchen", WIDTH / 2, y);

  // Soft Pastel Branch Pill
  y += 46;
  const pillText = isPureVeg
    ? "SHOP 69  ·  100% PURE VEG"
    : "SHOP 118  ·  VEG & NON-VEG";
  const pillW = 540;
  const pillH = 56;
  drawRoundedRect(ctx, (WIDTH - pillW) / 2, y, pillW, pillH, 28);
  ctx.fillStyle = isPureVeg ? "#EBF3EF" : "#F9ECE9";
  ctx.fill();
  ctx.strokeStyle = isPureVeg ? "#D3E4DC" : "#EED3CD";
  ctx.lineWidth = 2;
  ctx.stroke();

  ctx.fillStyle = accentColor;
  ctx.font = `600 25px ${sansFont}`;
  ctx.fillText(pillText, WIDTH / 2, y + 37);

  // Date & Panchang
  y += 108;
  ctx.fillStyle = "#6B655D";
  ctx.font = `600 32px ${sansFont}`;
  ctx.fillText(formatHumanDate(date), WIDTH / 2, y);

  if (resolvedMenu.panchang) {
    y += 50;
    ctx.fillStyle = "#9A5B13";
    ctx.font = `600 27px ${sansFont}`;
    const pText = `${resolvedMenu.panchang.name_en} · ${resolvedMenu.panchang.name_mr}`;
    const pLines = wrapTextLines(ctx, pText, WIDTH - innerPad * 2 - 120);
    for (const line of pLines.slice(0, 2)) {
      ctx.fillText(line, WIDTH / 2, y);
      y += 38;
    }
  } else {
    y += 34;
  }

  // Hairline Divider
  const contentX = innerPad + 64;
  const contentW = WIDTH - contentX * 2;
  ctx.strokeStyle = "#E6E0D4";
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(contentX, y);
  ctx.lineTo(contentX + contentW, y);
  ctx.stroke();

  y += 56;
  const footerReservedY = HEIGHT - innerPad - 132;
  const availableH = footerReservedY - y;

  const activeBySlot = MEAL_SLOTS.map((slot) => ({
    slot,
    entries: resolvedMenu.slots[slot].filter(
      (entry) =>
        !entry.lockedByPanchang &&
        !(isPureVeg && entry.dish.diet_type === "non_veg"),
    ),
  })).filter((group) => group.entries.length > 0);

  const totalDishes = activeBySlot.reduce(
    (sum, g) => sum + g.entries.length,
    0,
  );
  const compact = totalDishes > 8 || availableH < 950;
  const slotHeaderSize = compact ? 24 : 26;
  const dishTitleSize = compact ? 32 : 38;
  const dishLocalSize = compact ? 24 : 27;
  const rowGap = compact ? 18 : 26;

  ctx.textAlign = "left";

  if (activeBySlot.length === 0) {
    ctx.textAlign = "center";
    ctx.fillStyle = "#6B655D";
    ctx.font = `500 34px ${serifFont}`;
    ctx.fillText("Fresh dishes being updated shortly", WIDTH / 2, y + 120);
  } else {
    for (const group of activeBySlot) {
      if (y > footerReservedY - 90) break;

      ctx.fillStyle = secondaryAccent;
      ctx.font = `700 ${slotHeaderSize}px ${sansFont}`;
      ctx.fillText(SLOT_TITLES[group.slot].label.toUpperCase(), contentX, y);

      // Subtle rule beside slot label
      const labelW = ctx.measureText(
        SLOT_TITLES[group.slot].label.toUpperCase(),
      ).width;
      ctx.strokeStyle = "#F0ECE3";
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(contentX + labelW + 20, y - 8);
      ctx.lineTo(contentX + contentW, y - 8);
      ctx.stroke();

      y += compact ? 42 : 52;

      for (const entry of group.entries) {
        if (y > footerReservedY - 60) break;

        // Muted pastel diet indicator dot
        const dotColor =
          entry.dish.diet_type === "pure_veg"
            ? "#1F4D3A"
            : entry.dish.diet_type === "upvas"
              ? "#C86D3B"
              : "#8C3B2B";
        ctx.fillStyle = dotColor;
        ctx.beginPath();
        ctx.arc(contentX + 10, y - 11, 8, 0, Math.PI * 2);
        ctx.fill();

        const titleText = entry.dish.name_en;
        ctx.fillStyle = "#1C1917";
        ctx.font = `600 ${dishTitleSize}px ${sansFont}`;
        const wrapped = wrapTextLines(ctx, titleText, contentW - 48);
        for (const wLine of wrapped.slice(0, 2)) {
          ctx.fillText(wLine, contentX + 36, y);
          y += compact ? 38 : 44;
        }

        if (entry.dish.name_local) {
          ctx.fillStyle = "#6B655D";
          ctx.font = `400 ${dishLocalSize}px ${sansFont}`;
          const localLines = wrapTextLines(
            ctx,
            entry.dish.name_local,
            contentW - 48,
          );
          ctx.fillText(localLines[0], contentX + 36, y - 4);
          y += compact ? 30 : 34;
        }

        y += rowGap * 0.45;
      }

      y += compact ? 22 : 34;
    }
  }

  // Editorial Footer
  ctx.strokeStyle = "#E6E0D4";
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(contentX, footerReservedY);
  ctx.lineTo(contentX + contentW, footerReservedY);
  ctx.stroke();

  ctx.textAlign = "center";
  ctx.fillStyle = "#1C1917";
  ctx.font = `500 29px ${serifFont}`;
  ctx.fillText(
    "Homestyle Meals · Dine-In & Parcel Ready",
    WIDTH / 2,
    footerReservedY + 56,
  );
  ctx.fillStyle = accentColor;
  ctx.font = `600 22px ${sansFont}`;
  ctx.fillText("SHOBHA'S KITCHEN · MUMBAI", WIDTH / 2, footerReservedY + 96);

  const dataUrl = canvas.toDataURL("image/png");
  const blob = await new Promise<Blob>((resolve, reject) => {
    canvas.toBlob((b) => {
      if (b) resolve(b);
      else reject(new Error("Canvas PNG blob export failed."));
    }, "image/png");
  });

  const fileName = `shobhas-kitchen-${branch.toLowerCase()}-${date}.png`;
  return { dataUrl, blob, fileName };
}
