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

  lines.push(
    "",
    "✨ Authentic Maharashtrian Homestyle Meals · Dine-In, Parcel & Party Orders",
    "📍 Ananta Tower, Sector 6, Opp. Bamandongri Stn, Ulwe",
    "📞 87677 12477 · 93268 66076 | @_shobhas_kitchen_ulwe",
  );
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

function drawMiniChefCrest(
  ctx: CanvasRenderingContext2D,
  cx: number,
  cy: number,
  r: number,
) {
  ctx.save();

  // Outer Espresso + Turmeric Gold Halo
  ctx.beginPath();
  ctx.arc(cx, cy, r + 6, 0, Math.PI * 2);
  ctx.fillStyle = "#E5A01D";
  ctx.fill();

  const flameGrad = ctx.createLinearGradient(cx, cy - r, cx, cy + r);
  flameGrad.addColorStop(0, "#F6C343");
  flameGrad.addColorStop(0.55, "#EC7B1A");
  flameGrad.addColorStop(1, "#B91C1C");

  ctx.beginPath();
  ctx.arc(cx, cy, r, 0, Math.PI * 2);
  ctx.fillStyle = flameGrad;
  ctx.fill();
  ctx.lineWidth = 3;
  ctx.strokeStyle = "#2D1810";
  ctx.stroke();

  // Clip inside emblem
  ctx.beginPath();
  ctx.arc(cx, cy, r - 1.5, 0, Math.PI * 2);
  ctx.clip();

  // Chef shoulders
  ctx.beginPath();
  ctx.moveTo(cx - r * 0.6, cy + r * 0.9);
  ctx.quadraticCurveTo(cx, cy + r * 0.15, cx + r * 0.6, cy + r * 0.9);
  ctx.closePath();
  ctx.fillStyle = "#FFFFFF";
  ctx.fill();
  ctx.lineWidth = 2.5;
  ctx.strokeStyle = "#2D1810";
  ctx.stroke();

  // Face
  ctx.beginPath();
  ctx.arc(cx, cy + r * 0.02, r * 0.3, 0, Math.PI * 2);
  ctx.fillStyle = "#F5C8A8";
  ctx.fill();
  ctx.stroke();

  // Bindi & smile
  ctx.beginPath();
  ctx.arc(cx, cy - r * 0.07, r * 0.045, 0, Math.PI * 2);
  ctx.fillStyle = "#B91C1C";
  ctx.fill();

  ctx.beginPath();
  ctx.arc(cx, cy + r * 0.08, r * 0.11, 0.2, Math.PI - 0.2);
  ctx.strokeStyle = "#881515";
  ctx.lineWidth = 2.5;
  ctx.stroke();

  // Chef Hat
  ctx.beginPath();
  ctx.ellipse(cx, cy - r * 0.42, r * 0.34, r * 0.2, 0, 0, Math.PI * 2);
  ctx.fillStyle = "#FFFFFF";
  ctx.fill();
  ctx.strokeStyle = "#2D1810";
  ctx.lineWidth = 2.5;
  ctx.stroke();

  ctx.fillRect(cx - r * 0.28, cy - r * 0.32, r * 0.56, r * 0.14);
  ctx.strokeRect(cx - r * 0.28, cy - r * 0.32, r * 0.56, r * 0.14);

  ctx.restore();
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
  const accentColor = isPureVeg ? "#1F5E3B" : "#A61C1C";
  const secondaryAccent = "#DF6A18";

  const serifFont =
    '"Fraunces", "Georgia", "Noto Sans Devanagari", serif';
  const sansFont =
    '"Plus Jakarta Sans", "Noto Sans Devanagari", "Nirmala UI", system-ui, sans-serif';

  // Warm Haldi-Ivory Outer Canvas
  ctx.fillStyle = "#FBF6EE";
  ctx.fillRect(0, 0, WIDTH, HEIGHT);

  // Outer Editorial Frame
  const outerPad = 42;
  const cardW = WIDTH - outerPad * 2;
  const cardH = HEIGHT - outerPad * 2;
  drawRoundedRect(ctx, outerPad, outerPad, cardW, cardH, 40);
  ctx.fillStyle = "#FFFFFF";
  ctx.fill();
  ctx.strokeStyle = accentColor;
  ctx.lineWidth = 4;
  ctx.stroke();

  // Inner Turmeric Gold Border
  const innerPad = 62;
  drawRoundedRect(
    ctx,
    innerPad,
    innerPad,
    WIDTH - innerPad * 2,
    HEIGHT - innerPad * 2,
    28,
  );
  ctx.strokeStyle = "#E5A01D";
  ctx.lineWidth = 2.2;
  ctx.stroke();

  // Deep Espresso Wood Masthead Banner
  const bannerX = innerPad + 14;
  const bannerY = innerPad + 14;
  const bannerW = WIDTH - (innerPad + 14) * 2;
  const bannerH = 290;
  drawRoundedRect(ctx, bannerX, bannerY, bannerW, bannerH, 24);
  ctx.fillStyle = "#2D1810";
  ctx.fill();

  // Top Toran Gradient Accent inside Masthead
  const toranGrad = ctx.createLinearGradient(bannerX + 24, 0, bannerX + bannerW - 24, 0);
  toranGrad.addColorStop(0, "#A61C1C");
  toranGrad.addColorStop(0.35, "#DF6A18");
  toranGrad.addColorStop(0.5, "#E5A01D");
  toranGrad.addColorStop(0.65, "#DF6A18");
  toranGrad.addColorStop(1, "#A61C1C");
  drawRoundedRect(ctx, bannerX + 24, bannerY + 18, bannerW - 48, 8, 4);
  ctx.fillStyle = toranGrad;
  ctx.fill();

  // Vector Chef Crest inside Masthead
  drawMiniChefCrest(ctx, bannerX + 122, bannerY + 152, 68);

  // Masthead Text
  ctx.textAlign = "left";
  ctx.fillStyle = "#F6C343";
  ctx.font = `700 25px ${sansFont}`;
  ctx.fillText("॥ शोभा च किचन ॥  ·  TODAY'S MENU", bannerX + 220, bannerY + 96);

  ctx.fillStyle = "#FFF9F0";
  ctx.font = `600 64px ${serifFont}`;
  ctx.fillText("Shobha's Kitchen", bannerX + 220, bannerY + 174);

  ctx.fillStyle = "#E8D9C3";
  ctx.font = `italic 500 26px ${serifFont}`;
  ctx.fillText("We serve authentic food with love..!", bannerX + 220, bannerY + 224);

  // Soft Pastel Branch Pill
  let y = bannerY + bannerH + 34;
  ctx.textAlign = "center";
  const pillText = isPureVeg
    ? "SHOP 69  ·  100% PURE VEG"
    : "SHOP 118  ·  VEG & NON-VEG";
  const pillW = 540;
  const pillH = 56;
  drawRoundedRect(ctx, (WIDTH - pillW) / 2, y, pillW, pillH, 28);
  ctx.fillStyle = isPureVeg ? "#EBF5EE" : "#FCECEC";
  ctx.fill();
  ctx.strokeStyle = isPureVeg ? "#C9E4D2" : "#F3C8C8";
  ctx.lineWidth = 2.5;
  ctx.stroke();

  ctx.fillStyle = accentColor;
  ctx.font = `700 25px ${sansFont}`;
  ctx.fillText(pillText, WIDTH / 2, y + 37);

  // Date & Panchang
  y += 104;
  ctx.fillStyle = "#24150E";
  ctx.font = `600 34px ${sansFont}`;
  ctx.fillText(formatHumanDate(date), WIDTH / 2, y);

  if (resolvedMenu.panchang) {
    y += 48;
    ctx.fillStyle = "#9C4E08";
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
  const contentX = innerPad + 60;
  const contentW = WIDTH - contentX * 2;
  ctx.strokeStyle = "#E8D9C3";
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(contentX, y);
  ctx.lineTo(contentX + contentW, y);
  ctx.stroke();

  y += 54;
  const footerReservedY = HEIGHT - innerPad - 166;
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
  const compact = totalDishes > 8 || availableH < 900;
  const slotHeaderSize = compact ? 24 : 26;
  const dishTitleSize = compact ? 32 : 38;
  const dishLocalSize = compact ? 24 : 27;
  const rowGap = compact ? 18 : 26;

  ctx.textAlign = "left";

  if (activeBySlot.length === 0) {
    ctx.textAlign = "center";
    ctx.fillStyle = "#6E5141";
    ctx.font = `500 34px ${serifFont}`;
    ctx.fillText("Fresh dishes being updated shortly", WIDTH / 2, y + 120);
  } else {
    for (const group of activeBySlot) {
      if (y > footerReservedY - 90) break;

      ctx.fillStyle = secondaryAccent;
      ctx.font = `700 ${slotHeaderSize}px ${sansFont}`;
      ctx.fillText(SLOT_TITLES[group.slot].label.toUpperCase(), contentX, y);

      const labelW = ctx.measureText(
        SLOT_TITLES[group.slot].label.toUpperCase(),
      ).width;
      ctx.strokeStyle = "#F2E7D6";
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(contentX + labelW + 20, y - 8);
      ctx.lineTo(contentX + contentW, y - 8);
      ctx.stroke();

      y += compact ? 42 : 52;

      for (const entry of group.entries) {
        if (y > footerReservedY - 60) break;

        const dotColor =
          entry.dish.diet_type === "pure_veg"
            ? "#1F5E3B"
            : entry.dish.diet_type === "upvas"
              ? "#DF6A18"
              : "#A61C1C";
        ctx.fillStyle = dotColor;
        ctx.beginPath();
        ctx.arc(contentX + 10, y - 11, 8, 0, Math.PI * 2);
        ctx.fill();

        const titleText = entry.dish.name_en;
        ctx.fillStyle = "#24150E";
        ctx.font = `600 ${dishTitleSize}px ${sansFont}`;
        const wrapped = wrapTextLines(ctx, titleText, contentW - 48);
        for (const wLine of wrapped.slice(0, 2)) {
          ctx.fillText(wLine, contentX + 36, y);
          y += compact ? 38 : 44;
        }

        if (entry.dish.name_local) {
          ctx.fillStyle = "#6E5141";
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

  // Festive Footer
  ctx.strokeStyle = "#E8D9C3";
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(contentX, footerReservedY);
  ctx.lineTo(contentX + contentW, footerReservedY);
  ctx.stroke();

  ctx.textAlign = "center";
  ctx.fillStyle = "#24150E";
  ctx.font = `600 28px ${serifFont}`;
  ctx.fillText(
    "Ananta Tower, Sector 6, Opp. Bamandongri Stn, Ulwe",
    WIDTH / 2,
    footerReservedY + 52,
  );
  ctx.fillStyle = "#6E5141";
  ctx.font = `500 23px ${sansFont}`;
  ctx.fillText(
    "Dine-In · Parcel · Party Orders  |  @_shobhas_kitchen_ulwe",
    WIDTH / 2,
    footerReservedY + 94,
  );
  ctx.fillStyle = accentColor;
  ctx.font = `700 23px ${sansFont}`;
  ctx.fillText(
    "CALL / WHATSAPP: 87677 12477 · 93268 66076",
    WIDTH / 2,
    footerReservedY + 134,
  );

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
