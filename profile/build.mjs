// Draws every README card from data/stats.json into ../assets, then writes ../README.md.
// Motion rule: an animation has to show the number changing. Nothing just fades in.
import { mkdir, readFile, writeFile } from "node:fs/promises";

const here = (path) => new URL(path, import.meta.url);
const stats = JSON.parse(await readFile(here("data/stats.json"), "utf8"));
const font = async (name) => (await readFile(here("fonts/" + name + ".woff2"))).toString("base64");
const fonts = { display: await font("display"), body: await font("body"), bold: await font("bold") };

const ORANGE = "#FF5A1F", INK = "#14181A", SOFT = "#414B4F", ONINK = "#B4BDC0", CONCRETE = "#E6E9EA", SKY = "#A9DAF2", YELLOW = "#FFC93C", WHITE = "#FFF", GONE = "#14181A33";
const n2 = (v) => +v.toFixed(2);
const num = (v) => Math.round(v).toLocaleString("en-US");
const esc = (s) => s.replace(/&/g, "&amp;").replace(/</g, "&lt;");
const range = (n, f = (i) => i) => Array.from({ length: n }, (_, i) => f(i));

// ---------- drawing ----------
let css, uid;
const text = (s, x, y, size, o = {}) =>
	'<text x="' + x + '" y="' + y + '" font-size="' + size + '" class="' + (o.font ?? "body") + (o.cls ? " " + o.cls : "") + '" fill="' + (o.fill ?? INK) + '"' + (o.anchor ? ' text-anchor="' + o.anchor + '"' : "") + ">" + esc(s) + "</text>";
const big = (s, x, y, size, o = {}) => text(s, x, y, size, { ...o, font: "display" });
const lines = (list, x, y, size, o) => list.map((s, i) => text(s, x, y + i * Math.round(size * 1.35), size, o)).join("");
// Round line caps draw a dot in a few bytes, which keeps thousands of them cheap.
const dots = (points, r, fill, attrs = "") =>
	points.length ? '<path d="' + points.map(([x, y]) => "M" + n2(x) + " " + n2(y) + "h.01").join("") + '" stroke="' + fill + '" stroke-width="' + n2(r * 2) + '" stroke-linecap="round" fill="none" ' + attrs + "/>" : "";
const grid = (count, cols, pitch, x, y) => range(count, (i) => [x + pitch / 2 + (i % cols) * pitch, y + pitch / 2 + Math.floor(i / cols) * pitch]);
const arrow = (x, y, s, fill) => '<path d="M' + x + " " + (y + s) + "l" + s + " " + -s + "m" + -s * 0.85 + " 0h" + s * 0.85 + "v" + s * 0.85 + '" fill="none" stroke="' + fill + '" stroke-width="3.2" stroke-linecap="round" stroke-linejoin="round"/>';

// ---------- motion ----------
const pct = (t, total) => n2((t / total) * 100) + "%";
const animate = (frames, rule) => {
	const name = "k" + uid++;
	css += "@keyframes " + name + "{" + frames + "}." + name + "{animation:" + name + " " + rule + "}";
	return name;
};
// Shows values one after another between start and end. The last one is what a still image shows.
const roll = (values, start, end, total, x, y, size, o = {}) => {
	const step = (end - start) / (values.length - 1);
	// A tabular 1 sits in the middle of a wide slot, which would leave the number indented.
	if (!o.anchor && values.at(-1).startsWith("1")) x = n2(x - size * 0.1);
	return values.map((v, i) => {
		const last = i === values.length - 1;
		const from = i === 0 ? 0 : start + (i - 1) * step;
		const to = start + i * step;
		const frames = (from > 0 ? "0%{opacity:0}" : "") + pct(from, total) + "{opacity:1}" + (last ? "" : pct(to, total) + "{opacity:0}100%{opacity:0}");
		const cls = animate(frames, total + "s step-end infinite both");
		return big(v, x, y, size, { ...o, cls: cls + " t" + (last ? "" : " off") });
	}).join("");
};
const between = (a, b, steps, format) => range(steps + 1, (i) => format(a + (b - a) * (1 - (1 - i / steps) ** 2)));

const card = (w, h, fill, draw) => {
	css = "";
	uid = 0;
	const body = draw();
	const used = Object.keys(fonts).filter((f) => new RegExp('class="' + f + "\\b").test(body));
	const faces = used.map((f) => '@font-face{font-family:"' + f + '";src:url(data:font/woff2;base64,' + fonts[f] + ') format("woff2")}.' + f + '{font-family:"' + f + '",' + (f === "display" ? '"Arial Narrow",' : "") + "sans-serif" + (f === "body" ? "" : ";font-weight:700") + "}").join("");
	const edge = fill === INK ? ' stroke="#30393D"' : "";
	return '<svg xmlns="http://www.w3.org/2000/svg" width="' + w + '" height="' + h + '" viewBox="0 0 ' + w + " " + h + '"><style>' + faces + ".off{opacity:0}.t{font-variant-numeric:tabular-nums}" + css + "@media(prefers-reduced-motion:reduce){*{animation:none!important}}</style>" +
		'<clipPath id="c"><rect x="6" y="6" width="' + (w - 12) + '" height="' + (h - 12) + '" rx="28"/></clipPath><g clip-path="url(#c)"><rect x="6" y="6" width="' + (w - 12) + '" height="' + (h - 12) + '" rx="28" fill="' + fill + '"' + edge + '/><g transform="translate(6 6)">' + body + "</g></g></svg>\n";
};

// ---------- cards ----------
const cards = {};
const L = 26; // inner margin

cards.hero = card(846, 384, ORANGE, () => {
	const drop = animate("0%{transform:translateY(-190px)}7%{transform:translateY(12px)}10%,100%{transform:none}", "9s cubic-bezier(.3,0,.4,1) infinite both");
	return text("Athalla Barka Fadhil", L, 46, 22, { font: "bold" }) + text("athalla.cv", 808, 46, 22, { font: "bold", anchor: "end" }) +
		big("I make numbers", 24, 183, 132) + big("go", 24, 309, 132) +
		'<clipPath id="d"><rect x="150" y="196" width="310" height="180"/></clipPath><g clip-path="url(#d)">' + big("down", 172, 309, 132, { cls: drop }) + "</g>" +
		lines(["DevOps and backend engineer in", "Surabaya. I cut load times, query", "counts and CPU usage, then keep", "the servers running."], 474, 232, 21);
});

// Same seed on every build, so the daily refresh does not redraw the scatter.
const random = (seed) => () => {
	seed = (seed + 0x6d2b79f5) | 0;
	let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
	t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
	return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
};

cards.queries = card(564, 492, SKY, () => {
	const T = 13, COLS = 59;
	const rnd = random(1759);
	const all = grid(1759, COLS, 8.47, L, 130);
	// Smooth noise: neighbours share a fate, but no two areas look alike.
	const lattice = range(80, rnd);
	const noise = (x, y) => {
		const i = Math.floor(x), j = Math.floor(y), u = (x - i) ** 2 * (3 - 2 * (x - i)), v = (y - j) ** 2 * (3 - 2 * (y - j));
		const at = (a, b) => lattice[(a + b * 9) % 80];
		return (at(i, j) * (1 - u) + at(i + 1, j) * u) * (1 - v) + (at(i, j + 1) * (1 - u) + at(i + 1, j + 1) * u) * v;
	};
	// The 17 that stay, picked so they do not touch.
	const kept = [];
	while (kept.length < 17) {
		const p = all[Math.floor(rnd() * all.length)];
		if (kept.every((q) => Math.hypot(p[0] - q[0], p[1] - q[1]) > 52)) kept.push(p);
	}
	// The field gives way near the lower right first, then the break eats its way outward.
	const loose = all.filter((p) => !kept.includes(p)).map((p) => {
		const [x, y] = p;
		const distance = Math.hypot((x - 395) / 500, (y - 330) / 330);
		return { p, at: 1.5 + 2.9 * Math.min(1, Math.max(0, distance * 0.62 + noise(x / 62, y / 62) * 0.62 - 0.12)) + (rnd() + rnd() - 1) * 0.3 };
	}).sort((a, b) => a.at - b.at);
	const pieces = [];
	for (let i = 0; i < loose.length; i += 39) {
		// Three handfuls out of each moment, each with its own speed and drift.
		const hands = [[], [], []];
		loose.slice(i, i + 39).forEach((d) => hands[Math.floor(rnd() * 3)].push(d));
		hands.filter((h) => h.length).forEach((h) => pieces.push({ dots: h.map((d) => d.p), at: h[0].at }));
	}
	const falling = pieces.map(({ dots: points, at }) => {
		const time = 0.6 + rnd() * 0.55, drift = n2((rnd() - 0.5) * 70), back = 11.2 + rnd() * 1.3;
		const cls = animate("0%," + pct(at, T) + "{opacity:1;transform:none;animation-timing-function:cubic-bezier(.45,0,.95,.55)}" + pct(at + time, T) + "{opacity:1;transform:translate(" + drift + "px,400px)}" + pct(at + time + 0.01, T) + "{opacity:0;transform:none}" + pct(back, T) + "{opacity:0}" + pct(back + 0.01, T) + ",100%{opacity:1;transform:none}", T + "s linear infinite both");
		return dots(points, 2.9, INK, 'class="off ' + cls + '"');
	}).join("");
	// Left to right in the field stays left to right in the row, so the paths do not cross much.
	const row = grid(17, 17, 11.8, L, 424);
	const survivors = kept.sort((a, b) => a[0] - b[0]).map(([x, y], i) => {
		const [tx, ty] = row[i], go = 5.3 + rnd() * 0.9;
		const home = "transform:translate(" + n2(x - tx) + "px," + n2(y - ty) + "px)";
		return dots([[tx, ty]], 5, ORANGE, 'class="' + animate("0%{" + home + " scale(.58);opacity:1;stroke:" + INK + "}" + pct(4.5, T) + "{" + home + " scale(.58);opacity:1;stroke:" + INK + "}" + pct(4.9, T) + "," + pct(go, T) + "{" + home + ";opacity:1;stroke:" + ORANGE + ";animation-timing-function:cubic-bezier(.6,0,.2,1)}" + pct(go + 0.9, T) + "," + pct(11.6, T) + "{transform:none;opacity:1;stroke:" + ORANGE + "}" + pct(11.61, T) + "{transform:none;opacity:0;stroke:" + ORANGE + "}" + pct(12.4, T) + "{" + home + " scale(.58);opacity:0;stroke:" + INK + "}" + pct(12.41, T) + ",100%{" + home + " scale(.58);opacity:1;stroke:" + INK + "}", T + "s linear infinite both") + '" style="transform-origin:' + n2(tx) + "px " + n2(ty) + 'px"');
	}).join("");
	// The counter reads what is really left at that moment.
	const start = 1.5, end = 4.9, steps = 34;
	const left = range(steps + 1, (i) => num(17 + loose.filter((d) => d.at > start + ((end - start) * i) / steps).length)).with(0, "1,759").with(steps, "17");
	return big("1,759", L, 100, 92) + lines(["queries to add one intern to", "an HR system"], 236, 66, 21) + dots(all, 2.9, GONE) + falling +
		'<rect y="392" width="552" height="88" fill="' + SKY + '"/>' + survivors +
		roll(left, start, end, T, 368, 454, 64, { anchor: "end" }) + lines(["after my rewrite,", "99% fewer"], 380, 428, 21);
});

cards.cpu = card(282, 492, INK, () => {
	const T = 10;
	const shrink = animate("0%,14%{transform:translate(-76.9px,-144.9px) scale(4.016)}30%,94%{transform:none}100%{transform:translate(-76.9px,-144.9px) scale(4.016)}", T + "s cubic-bezier(.77,0,.18,1) infinite both");
	return big("53%", L, 100, 92, { fill: CONCRETE }) + '<circle cx="126" cy="230" r="100" fill="' + CONCRETE + '"/>' +
		'<g class="' + shrink + '" style="transform-origin:202.9px 374.9px"><circle cx="202.9" cy="374.9" r="24.9" fill="' + ORANGE + '"/></g>' +
		roll(between(53, 3.29, 24, (v) => (v > 9.99 ? v.toFixed(1) : v.toFixed(2)) + "%"), 1.4, 3, T, L, 396, 60, { fill: ORANGE }) + lines(["CPU for monitoring at", "Arkalearn"], L, 432, 20, { fill: ONINK });
});

cards["page-load"] = card(423, 352, YELLOW, () => {
	// Real time: one dot is 0.05 s, so the old page really does take 3.75 s to finish.
	const T = 10;
	const points = grid(75, 15, 23.9, L, 150);
	const lit = points.map((p, i) => {
		const t = 0.4 + (i + 1) * 0.05;
		const cls = animate("0%{opacity:0}" + pct(t, T) + ",97%{opacity:1}100%{opacity:0}", T + "s step-end infinite both");
		return dots([p], 9, i < 26 ? INK : "#C69A24", 'class="' + cls + '"');
	}).join("");
	return roll(range(27, (i) => Math.min(i * 0.05, 1.31).toFixed(2) + " s").with(26, "1.31 s"), 0.4, 1.71, T, L, 112, 92) +
		lines(["page load, down", "from 3.75 s"], 244, 78, 21) + dots(points, 9, GONE) + lit + text("PT Avia Avian HR system", L, 303, 20);
});

cards.db = card(423, 352, CONCRETE, () => {
	const T = 10;
	const points = grid(540, 36, 9.97, L, 132);
	const rows = range(13, (r) => points.slice(Math.max(82, 72 + r * 36), 108 + r * 36)).filter((r) => r.length);
	const removed = rows.map((row, i) => dots(row, 3.7, INK, 'class="' + animate("0%," + pct(1.4 + (rows.length - i) * 0.14, T) + "{opacity:1}" + pct(1.41 + (rows.length - i) * 0.14, T) + ",96%{opacity:0}100%{opacity:1}", T + "s step-end infinite both") + ' off"')).join("");
	return roll(between(0, 85, 24, (v) => Math.round(v) + "%"), 1.4, 3.4, T, L, 112, 100) + lines(["fewer database", "queries, 540 to 82"], 206, 78, 21) +
		dots(points.slice(82), 3.7, GONE) + removed + dots(points.slice(0, 82), 3.7, ORANGE) + text("Same HR system", L, 309, 20);
});

cards["page-weight"] = card(846, 332, ORANGE, () => {
	// One dot is 0.1 MB. The whole field squeezes into the nine dots that are left.
	const T = 11, rnd = random(286);
	const all = grid(286, 52, 15.04, L, 150);
	const rest = grid(9, 9, 24, L, 262);
	const groups = range(44, () => []);
	all.forEach((p) => groups[Math.min(43, Math.max(0, Math.floor(((p[0] - L) / 782) * 34 + rnd() * 10)))].push(p));
	const squeeze = groups.map((points, i) => {
		const at = 1.3 + (43 - i) * 0.045, [tx, ty] = rest[Math.min(8, Math.floor(i / 5))];
		const cls = animate("0%," + pct(at, T) + "{opacity:1;transform:none;animation-timing-function:cubic-bezier(.6,0,.85,.4)}" + pct(at + 0.75, T) + "{opacity:1;transform:scale(.02)}" + pct(at + 0.76, T) + ",96%{opacity:0;transform:none}100%{opacity:1}", T + "s linear infinite both");
		return dots(points, 5.6, INK, 'class="off ' + cls + '" style="transform-origin:' + n2(tx) + "px " + n2(ty) + 'px"');
	}).join("");
	return roll(between(28.6, 0.9, 27, (v) => v.toFixed(1) + " MB"), 1.9, 4, T, L, 116, 110) + lines(["to open one program page on", "arkalearn.com, down from 28.6 MB"], 380, 70, 21) +
		dots(all, 5.6, GONE) + squeeze + dots(rest, 9, WHITE, 'class="' + animate("0%," + pct(2, T) + "{opacity:0}" + pct(2.4, T) + ",96%{opacity:1}100%{opacity:0}", T + "s linear infinite both") + '"') + text("One dot is 0.1 MB", 808, 282, 20, { anchor: "end" });
});

cards["test-db"] = card(846, 330, INK, () => {
	// One dot is one second. Both rows run together at ten times real speed.
	const T = 16, pitch = 12.8;
	const row = (seconds, y, color) => grid(seconds, 61, pitch, L, y).map((p, i) => dots([p], 5, color, 'class="' + animate("0%{opacity:0}" + pct(0.4 + (i + 1) * 0.1, T) + ",98%{opacity:1}100%{opacity:0}", T + "s step-end infinite both") + '"')).join("");
	return roll(range(27, (i) => i + " s"), 0.4, 3, T, L, 116, 110, { fill: ORANGE }) + lines(["for a fresh test database at Moria Fund, down from 121 s.", "It used to replay 182 migrations on every start."], 220, 78, 21, { fill: ONINK }) +
		text("Now", L, 166, 20, { fill: CONCRETE, font: "bold" }) + dots(grid(26, 61, pitch, L, 178), 5, "#30393D") + row(26, 178, ORANGE) +
		text("Before", L, 226, 20, { fill: CONCRETE, font: "bold" }) + dots(grid(121, 61, pitch, L, 238), 5, "#30393D") + row(121, 238, CONCRETE) +
		text("One dot is one second", 808, 292, 20, { fill: ONINK, anchor: "end" });
});

// Builds up, then rests until the loop starts again. Scrolling cannot trigger an SVG, so a card that
// played once would be finished before anyone reaches it.
const drawIn = (T, i, gap = 0.05) => 'class="' + animate("0%{opacity:0}" + pct(0.3 + i * gap, T) + ",99%{opacity:1}99.1%,100%{opacity:0}", T + "s step-end infinite both") + '"';

cards.total = card(423, 372, ORANGE, () => {
	const per = 25, cols = 7, pitch = 10.6;
	const width = 359 / Math.max(4, stats.years.length);
	const columns = stats.years.map(([year, count], i) => {
		const x = L + i * width;
		const rows = range(Math.ceil(count / per / cols), (r) => range(Math.min(cols, Math.round(count / per) - r * cols), (c) => [x + 5 + c * pitch, 306 - r * pitch]));
		return rows.map((row, r) => dots(row, 4.3, INK, drawIn(14, i * 4 + r, 0.07))).join("") + text(String(year), x, 340, 20, { font: "bold" });
	}).join("");
	return roll(between(0, stats.total, 28, num), 0.2, 2, 14, L, 100, 92) + lines(["contributions since", stats.years[0][0] + ", 25 per dot"], 222, 66, 19) + columns;
});

cards.streak = card(423, 372, SKY, () => {
	const names = ["S", "M", "T", "W", "T", "F", "S"];
	const full = ["Sunday", "Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"];
	const top = stats.weekdays.indexOf(Math.max(...stats.weekdays));
	const pitch = 11.4;
	const unit = Math.max(...stats.weekdays) / 36; // tallest day is 9 rows of 4
	const columns = stats.weekdays.map((count, d) => {
		const x = L + d * 52;
		const amount = Math.round(count / unit);
		return range(Math.ceil(amount / 4), (r) => dots(range(Math.min(4, amount - r * 4), (c) => [x + 5 + c * pitch, 302 - r * pitch]), 4.5, d === top ? ORANGE : INK, drawIn(17, d * 2 + r, 0.07))).join("") + text(names[d], x + 22, 340, 20, { font: "bold", anchor: "middle" });
	}).join("");
	return roll(range(stats.streak + 1, String), 0.2, 1.6, 17, L, 100, 92) + lines(["days in a row, my longest", "streak. Busiest: " + full[top]], 122, 66, 21) + columns;
});

cards.languages = card(846, 292, YELLOW, () => {
	const colors = [INK, ORANGE, WHITE, "#2E7FA8", "#9A6B00"];
	const list = stats.languages.slice(0, 5);
	const shares = list.map(([, share]) => Math.round(share * 100));
	const other = Math.max(0, 100 - shares.reduce((a, b) => a + b, 0));
	const points = grid(100, 50, 15.64, L, 150);
	let at = 0;
	const parts = [...shares.map((s, i) => [s, colors[i]]), [other, GONE]].map(([s, color]) => points.slice(at, (at += s)).map((p, i) => dots([p], 6.4, color, drawIn(15.5, at - s + i, 0.015))).join("")).join("");
	let x = L;
	const legend = list.map(([name], i) => {
		const label = name + " " + shares[i] + "%";
		const out = dots([[x + 7, 222]], 7, colors[i]) + text(label, x + 22, 229, 20);
		x += label.length * 10.4 + 46;
		return out;
	}).join("");
	return big(list[0][0], L, 100, 92) + text("is " + shares[0] + "% of my code. One dot is 1%,", 808, 66, 21, { anchor: "end" }) + text("weighted by " + num(stats.languageCommits) + " commits in 12 months", 808, 94, 21, { anchor: "end" }) + parts + legend;
});

const weekTotal = (w) => w.days.reduce((sum, [, n]) => sum + n, 0);
cards.contributions = card(846, 476, INK, () => {
	const totals = stats.weeks.map(weekTotal);
	const max = Math.max(...totals), best = totals.indexOf(max);
	const pitch = 782 / totals.length;
	const d = Math.min(3.3, 222 / Math.ceil(max / 4));
	const bars = totals.map((n, w) => dots(range(n, (i) => [L + 2 + w * pitch + (i % 4) * d, 400 - Math.floor(i / 4) * d]), 1.35, w === best ? ORANGE : CONCRETE, 'class="' + animate("0%," + pct(0.2 + w * 0.035, 19) + "{transform:translateY(240px);animation-timing-function:cubic-bezier(.23,1,.32,1)}" + pct(1.1 + w * 0.035, 19) + ",98%{transform:none;animation-timing-function:cubic-bezier(.5,0,.9,.6)}100%{transform:translateY(240px)}", "19s linear infinite both") + '"')).join("");
	let previous = "";
	const months = stats.weeks.map((w, i) => {
		const m = new Date(w.start).toLocaleDateString("en-US", { month: "short", timeZone: "UTC" });
		const show = m !== previous && i > 0 && i < totals.length - 2 && new Date(w.start).getUTCMonth() % 2 === 0;
		previous = m;
		return show ? text(m, n2(L + i * pitch), 436, 20, { fill: ONINK }) : "";
	}).join("");
	const right = best > totals.length / 2;
	return big("One number I let go up", L, 82, 72, { fill: CONCRETE }) + text(num(stats.lastYear) + " contributions in a year, one dot each", L, 126, 22, { fill: ONINK }) +
		'<clipPath id="g"><rect width="834" height="404"/></clipPath><g clip-path="url(#g)">' + bars + "</g>" + months +
		text(max + " in one week", n2(L + best * pitch + (right ? -12 : 24)), 190, 20, { fill: ORANGE, font: "bold", anchor: right ? "end" : "start" });
});

cards["pull-requests"] = card(564, 340, ORANGE, () => {
	const { total, merged, open } = stats.prs;
	const cols = Math.ceil(Math.sqrt((total * 500) / 164));
	const pitch = 500 / cols;
	const points = grid(total, cols, pitch, L, 136);
	const rows = range(Math.ceil(merged / cols), (r) => dots(points.slice(r * cols, Math.min(merged, (r + 1) * cols)), pitch * 0.38, INK, drawIn(16, r, 0.12))).join("");
	const closed = points.slice(merged + open).map(([x, y]) => '<circle cx="' + n2(x) + '" cy="' + n2(y) + '" r="' + n2(pitch * 0.31) + '" fill="none" stroke="' + INK + '" stroke-width="1.5"/>').join("");
	return roll(between(0, merged, 24, num), 0.2, 1.9, 16, L, 100, 92) + lines(["of " + num(total) + " pull requests merged.", open + " are open, " + (total - merged - open) + " closed."], 176, 66, 21) + rows + dots(points.slice(merged, merged + open), pitch * 0.38, WHITE) + closed;
});

cards.private = card(282, 340, CONCRETE, () => {
	const share = Math.round(stats.privateShare * 100);
	const points = grid(100, 20, 10.9, L, 194);
	return roll(between(0, share, 20, (v) => Math.round(v) + "%"), 0.2, 1.6, 18.5, L, 100, 92) + lines(["of contributions are in", "private repos"], L, 138, 20) +
		points.slice(0, share).map((p, i) => dots([p], 4.2, INK, drawIn(18.5, i, 0.014))).join("") + dots(points.slice(share), 4.2, ORANGE) + text("One dot is 1%", L, 290, 20);
});

// ---------- snake ----------
cards.snake = card(846, 330, INK, () => {
	const cols = stats.weeks.length, pitch = 782 / cols, top = 168;
	const key = (c, r) => c + "," + r;
	const food = new Map();
	stats.weeks.forEach((w, c) => w.days.forEach(([r, n]) => n && food.set(key(c, r), n)));
	const all = new Map(food);
	const LENGTH = 9;
	const path = [[-1, 3]];
	const eaten = [];
	while (food.size) {
		// Nearest day with work in it, leaning left so nothing is left behind.
		const left = Math.min(...[...food.keys()].map((k) => +k.split(",")[0]));
		const search = (body) => {
			const start = path.at(-1), from = new Map([[key(...start), null]]);
			const queue = [[...start, 0]];
			let best = null;
			for (let i = 0; i < queue.length; i++) {
				const [c, r, d] = queue[i];
				if (best && d > best.cost) break;
				if (food.has(key(c, r))) {
					const cost = d + 0.8 * (c - left);
					if (!best || cost < best.cost) best = { cost, at: key(c, r) };
				}
				for (const [x, y] of [[c, r + 1], [c, r - 1], [c + 1, r], [c - 1, r]]) {
					const k = key(x, y);
					if (x < -1 || x > cols || y < -1 || y > 7 || from.has(k) || body.has(k)) continue;
					from.set(k, key(c, r));
					queue.push([x, y, d + 1]);
				}
			}
			if (!best) return null;
			const route = [];
			for (let k = best.at; from.get(k) !== null; k = from.get(k)) route.unshift(k.split(",").map(Number));
			return route;
		};
		const route = search(new Set(path.slice(-LENGTH).map((p) => key(...p)))) ?? search(new Set());
		for (const p of route) {
			path.push(p);
			const k = key(...p);
			if (food.has(k)) {
				eaten.push([k, path.length - 1, food.get(k)]);
				food.delete(k);
			}
		}
	}
	const lead = LENGTH + 2;
	const [endC, endR] = path.at(-1);
	const route = [...range(lead, (i) => [-1 - lead + i, 3]), ...path, ...range(cols + lead - endC, (i) => [endC + 1 + i, endR])];
	const speed = 13, travel = (route.length - 1) / speed, T = travel + 3;
	const X = (c) => n2(L + (c + 0.5) * pitch), Y = (r) => n2(top + (r + 0.5) * pitch);
	const when = (i) => (i + lead) / speed;

	const max = Math.max(...all.values());
	const size = (n) => pitch * (0.17 + 0.27 * Math.sqrt(n / max));
	const blank = dots(stats.weeks.flatMap((w, c) => w.days.map(([r]) => [X(c), Y(r)])), 1.4, "#3A4448");
	const meals = eaten.map(([k, i, n]) => {
		const [c, r] = k.split(",").map(Number);
		return dots([[X(c), Y(r)]], size(n), CONCRETE, 'class="' + animate("0%," + pct(when(i), T) + "{opacity:1}" + pct(when(i) + 0.01, T) + ",99%{opacity:0}100%{opacity:1}", n2(T) + "s step-end infinite both") + '"');
	}).join("");

	css += ".s{offset-path:path('M" + route.map(([c, r]) => X(c) + " " + Y(r)).join("L") + "');offset-rotate:auto;offset-distance:45%;animation:go " + n2(T) + "s linear infinite both}@keyframes go{0%{offset-distance:0%}" + pct(travel, T) + ",100%{offset-distance:100%}}";
	// Three circles per cell overlap into one smooth body.
	const body = range(LENGTH * 3 - 2, (i) => LENGTH - 1 - i / 3).map((i) => {
		const r = n2(pitch * (0.52 - 0.034 * i));
		const face = i ? "" : '<circle cx="2" cy="-3" r="1.5" fill="' + INK + '"/><circle cx="2" cy="3" r="1.5" fill="' + INK + '"/>';
		return '<g class="s" style="animation-delay:' + n2(i / speed) + "s;offset-distance:" + n2(45 - (i * 100) / (route.length - 1)) + '%"><circle r="' + r + '" fill="' + ORANGE + '"/>' + face + "</g>";
	}).join("");

	// The counter loses exactly what the snake has eaten so far.
	let remaining = stats.lastYear;
	const marks = [[0, remaining]];
	eaten.forEach(([, i, n], e) => {
		remaining -= n;
		if (e % 3 === 2 || e === eaten.length - 1) marks.push([when(i), Math.max(0, remaining)]);
	});
	const counter = marks.map(([t, n], i) => {
		const until = marks[i + 1]?.[0] ?? T;
		const frames = (t ? "0%{opacity:0}" : "") + pct(t, T) + "{opacity:1}" + (until < T ? pct(until, T) + "{opacity:0}100%{opacity:0}" : "100%{opacity:1}");
		return big(num(n), L, 112, 104, { fill: ORANGE, cls: animate(frames, n2(T) + "s step-end infinite both") + (i ? " off" : "") });
	}).join("");
	console.log("snake", { steps: route.length, seconds: n2(T), left: remaining });
	return counter + lines(["contributions left. One dot is one day,", "and even this number has to go down."], 268, 76, 22, { fill: ONINK }) + blank + meals + body;
});

// ---------- timeline ----------
const roles = [
	["Covena AI", "DevSecOps Engineer", "2026-10", "2026-11"],
	["Moria Fund", "DevOps & Backend Engineer", "2026-03"],
	["PT Avia Avian", "Software Engineer Intern", "2026-01", "2026-07"],
	["SpeedForce.AI", "DevOps Intern", "2025-09", "2025-10"],
	["ARA 7.0", "Lead Backend Developer", "2025-09", "2026-04"],
	["Arkalearn", "Full-stack Developer", "2025-05"],
	["BEM ITS", "Co-Lead, DevOps & Backend", "2025-04", "2026-04"],
	["Futurest 2025", "IT Development Lead", "2024-10", "2025-04"],
	["INI LHO ITS 2025", "Backend Developer", "2024-10", "2025-01"],
	["Barunastra ITS", "Web Developer & UI Control", "2024-04", "2025-02"],
	["Smart City Lab", "Head of Laboratory Assistant", "2024-02"],
	["ARA 5.0", "Backend IT Staff", "2023-10", "2024-06"],
];
const month = (s) => +s.slice(0, 4) * 12 + +s.slice(5, 7) - 1;
cards.timeline = card(846, 844, CONCRETE, () => {
	const first = Math.min(...roles.map((r) => month(r[2]))), last = month(stats.updated), count = last - first + 1;
	const x0 = 270, m = 538 / count, T = 16;
	// Months pass left to right, so overlapping roles light up together.
	const tick = range(count, (i) => animate("0%{opacity:0}" + pct(0.4 + i * 0.11, T) + ",98%{opacity:1}100%{opacity:0}", T + "s step-end infinite both"));
	const lines_ = range(Math.floor(last / 12) - Math.floor(first / 12), (i) => Math.floor(first / 12) + 1 + i).map((y) => {
		const x = n2(x0 + (y * 12 - first) * m);
		return '<path d="M' + x + ' 160v644" stroke="#C0C7C9"/>' + text(String(y), x + 8, 174, 20, { font: "bold" });
	}).join("");
	const rows = roles.map(([name, role, start, end], i) => {
		const y = 192 + i * 51, from = month(start) - first, to = (end ? month(end) : last) - first;
		return text(name, L, y + 21, 21, { font: "bold" }) + text(role, L, y + 42, 17, { fill: SOFT }) +
			range(to - from + 1, (k) => dots([[x0 + (from + k + 0.5) * m, y + 23]], Math.min(5.6, m * 0.41), end ? INK : ORANGE, 'class="' + tick[from + k] + '"')).join("");
	}).join("");
	return big("Twelve roles, often at once", L, 82, 72) + text("One dot is one month. Orange roles are still running.", L, 126, 22) + lines_ + rows;
});

// ---------- work ----------
const work = (fill, name, url, copy, visual, linked = true) => card(423, 344, fill, () => visual() + big(name, L, 190, 56) + text(url, L, 226, 21, { font: "bold" }) + lines(copy, L, 260, 20) + (linked ? arrow(359, 160, 18, INK) : ""));
cards["work-moria-fund"] = work(YELLOW, "Moria Fund", "moriafund.com", ["Production, staging, dev and demo for a", "live mutual fund platform."], () => {
	const T = 6, stops = range(4, (i) => 40 + i * 82.75);
	const parcel = animate("0%,4%{transform:none}14%,20%{transform:translateX(82.75px)}30%,36%{transform:translateX(165.5px)}46%,58%{transform:translateX(248.25px)}68%,100%{transform:translateX(331px)}", T + "s ease-in-out infinite both");
	return '<path d="M40 57h331" stroke="' + INK + '" stroke-width="4"/>' + dots([...stops, 371].map((x) => [x, 57]), 14, INK) + '<g class="' + parcel + '"><circle cx="40" cy="57" r="9" fill="' + ORANGE + '"/></g>' +
		text("Push", L, 104, 20) + text("Checks", 288, 104, 20, { anchor: "middle" }) + text("Live", 385, 104, 20, { anchor: "end" });
});
cards["work-arkalearn"] = work(SKY, "Arkalearn", "arkalearn.com", ["Course page Lighthouse score, 41 to 99,", "since the server renders it."], () => {
	const T = 9;
	// Half a dial with 50 dots, two points each.
	const dial = range(50, (i) => [205.5 - 104 * Math.cos((Math.PI * (i + 0.5)) / 50), 134 - 104 * Math.sin((Math.PI * (i + 0.5)) / 50)]);
	const climb = dial.slice(20, 49).map((p, i) => dots([p], 3, ORANGE, 'class="' + animate("0%," + pct(1.2 + 1.9 * (i / 28) ** 1.6, T) + "{opacity:0}" + pct(1.21 + 1.9 * (i / 28) ** 1.6, T) + ",97%{opacity:1}100%{opacity:0}", T + "s step-end infinite both") + '"')).join("");
	return dots(dial, 3, GONE) + dots(dial.slice(0, 20), 3, ORANGE) + climb + roll(range(30, (i) => String(41 + 2 * i)), 1.2, 3.1, T, 205.5, 132, 74, { anchor: "middle" });
});
cards["work-bem-its"] = work(ORANGE, "BEM ITS", "bem-its.com", ["Private campus server, reachable", "through Cloudflare Tunnel."], () => {
	const flow = animate("0%{transform:none}100%{transform:translateX(35px)}", "900ms linear infinite");
	return '<rect x="27.5" y="41.5" width="356" height="61" rx="30.5" fill="none" stroke="' + INK + '" stroke-width="3"/><clipPath id="t"><rect x="42" y="42" width="290" height="60"/></clipPath><g clip-path="url(#t)">' + dots(range(10, (i) => [19 + i * 35, 72]), 6, INK, 'class="' + flow + '"') + "</g>" + dots([[353, 72]], 17, WHITE);
});
cards["work-smart-city-lab"] = work(CONCRETE, "Smart City Lab", "ITS Surabaya", ["GNS3 on PostgreSQL, so 124 students", "can use it. One dot each."], () => {
	const T = 8;
	return grid(124, 31, 11.58, L, 50).reduce((cols, p, i) => (cols[i % 31].push(p), cols), range(31, () => [])).map((col, i) => dots(col, 4.4, INK, 'class="' + animate("0%{opacity:.18}" + pct(0.4 + i * 0.06, T) + ",97%{opacity:1}100%{opacity:.18}", T + "s step-end infinite both") + '"')).join("");
}, false);

const icons = "aws,gcp,docker,terraform,githubactions,linux,nginx,cloudflare,git,grafana,prometheus,nestjs,go,laravel,ts,postgres,mysql,redis".split(",");
const files = await Promise.all(icons.map((i) => readFile(here("icons/" + i + ".svg"))));
cards.tools = card(846, 308, INK, () => big("What I use to do it", L, 74, 60, { fill: CONCRETE }) + files.map((f, i) => '<image x="' + (L + (i % 9) * 89.25) + '" y="' + (104 + Math.floor(i / 9) * 88) + '" width="68" height="68" href="data:image/svg+xml;base64,' + f.toString("base64") + '"/>').join(""));

cards.contact = card(846, 256, ORANGE, () => {
	const drop = animate("0%{transform:translateY(-120px)}8%{transform:translateY(8px)}10%,100%{transform:none}", "11s cubic-bezier(.3,0,.4,1) infinite both");
	return big("Got a number", L, 105, 100) + big("that’s too", L, 200, 100) +
		'<clipPath id="d"><rect y="112" width="834" height="132"/></clipPath><g clip-path="url(#d)">' + big("high?", 385.9, 200, 100, { cls: drop }) + "</g>";
});
for (const [id, label] of [["link-email", "Email"], ["link-cv", "CV"], ["link-linkedin", "LinkedIn"], ["link-website", "athalla.cv"]])
	cards[id] = card(211.5, 112, INK, () => big(label, 22, 62, 36, { fill: CONCRETE }) + arrow(160, 41, 17, ORANGE));

await mkdir(here("../assets"), { recursive: true });
await Promise.all(Object.entries(cards).map(([name, svg]) => writeFile(here("../assets/" + name + ".svg"), svg)));

// ---------- README ----------
const site = "https://athalla.cv", profile = "https://github.com/athallabf", linkedin = "https://www.linkedin.com/in/athallabf", mail = "mailto:athallabarka@gmail.com";
const { prs } = stats;
const layout = [
	["hero", 100, "Athalla Barka Fadhil: I make numbers go down. DevOps and backend engineer in Surabaya.", site],
	["queries", 66.66, "Adding one intern to an HR system: 1,759 queries, 17 after my rewrite, 99% fewer", site],
	["cpu", 33.33, "CPU for monitoring at Arkalearn: 53% to 3.29%", site],
	["page-weight", 100, "Opening one program page on arkalearn.com: 28.6 MB to 0.9 MB", "https://arkalearn.com"],
	["page-load", 50, "HR system page load at PT Avia Avian: 3.75 s to 1.31 s", site],
	["db", 50, "85% fewer database queries on the same HR system, 540 to 82", site],
	["test-db", 100, "A fresh test database at Moria Fund: 121 s to 26 s, without replaying 182 migrations", "https://moriafund.com"],
	["total", 50, num(stats.total) + " contributions since " + stats.years[0][0], profile],
	["streak", 50, "Longest streak: " + stats.streak + " days", profile],
	["languages", 100, "Languages: " + stats.languages.map(([n, s]) => n + " " + Math.round(s * 100) + "%").join(", "), profile + "?tab=repositories"],
	["contributions", 100, num(stats.lastYear) + " contributions in the last year, by week", profile],
	["pull-requests", 66.66, num(prs.merged) + " of " + num(prs.total) + " pull requests merged", "https://github.com/pulls?q=is%3Apr+author%3Aathallabf"],
	["private", 33.33, Math.round(stats.privateShare * 100) + "% of contributions are in private repositories", profile],
	["snake", 100, "A snake eats the contribution grid while the counter goes down to zero", profile],
	["timeline", 100, "Twelve roles since October 2023. Current: Moria Fund, Arkalearn, Smart City Lab", linkedin],
	["work-moria-fund", 50, "Moria Fund: production, staging, dev and demo for a live mutual fund platform", "https://moriafund.com"],
	["work-arkalearn", 50, "Arkalearn: Lighthouse score of the course page, 41 to 99, now rendered on the server", "https://arkalearn.com"],
	["work-bem-its", 50, "BEM ITS: private campus server, reachable through Cloudflare Tunnel", "https://bem-its.com"],
	["work-smart-city-lab", 50, "Smart City Lab, ITS Surabaya: GNS3 on PostgreSQL for 124 students", site],
	["tools", 100, "Tools: AWS, GCP, Docker, Terraform, GitHub Actions, Linux, Nginx, Cloudflare, Git, Grafana, Prometheus, NestJS, Go, Laravel, TypeScript, PostgreSQL, MySQL, Redis", site],
	["contact", 100, "Got a number that is too high?", mail],
	["link-email", 25, "Email", mail],
	["link-cv", 25, "Download CV", "https://dub.sh/CVAthalla"],
	["link-linkedin", 25, "LinkedIn", linkedin],
	["link-website", 25, "athalla.cv", site],
];
await writeFile(here("../README.md"), "<!-- Generated by profile/build.mjs. Edit that file, not this one. -->\n\n" + '<div align="center">' + layout.map(([name, w, alt, href]) => '<a href="' + href + '"><img src="assets/' + name + '.svg" width="' + w + '%" align="top" alt="' + alt + '"></a>').join("") + "</div>\n");
