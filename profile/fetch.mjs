// Refreshes data/stats.json. With only the Actions token, private work is invisible,
// so pull requests and languages are updated only when PROFILE_TOKEN is set.
import { readFile, writeFile } from "node:fs/promises";

const LOGIN = "athallabf";
const FIRST_YEAR = 2023;
const FILE = new URL("data/stats.json", import.meta.url);
const full = Boolean(process.env.PROFILE_TOKEN);
const token = process.env.PROFILE_TOKEN || process.env.GH_TOKEN;

async function gql(query) {
	for (let attempt = 1; ; attempt++) {
		const res = await fetch("https://api.github.com/graphql", {
			method: "POST",
			headers: { authorization: `bearer ${token}`, "content-type": "application/json", "user-agent": "profile-cards" },
			body: JSON.stringify({ query }),
		});
		// GitHub answers a query that takes too long with a 5xx, often as an HTML page.
		if (res.status >= 500 && attempt < 5) {
			console.log(`GitHub answered ${res.status}, attempt ${attempt}. Trying again.`);
			await new Promise((done) => setTimeout(done, attempt * 4000));
			continue;
		}
		const answer = await res.text();
		if (!res.ok) throw new Error(`GitHub answered ${res.status}: ${answer.slice(0, 200)}`);
		const body = JSON.parse(answer);
		if (body.errors) throw new Error(JSON.stringify(body.errors));
		return body.data.user;
	}
}

const old = JSON.parse(await readFile(FILE, "utf8").catch(() => "{}"));
const thisYear = new Date().getUTCFullYear();
const years = Array.from({ length: thisYear - FIRST_YEAR + 1 }, (_, i) => FIRST_YEAR + i);
const calendar = "contributionCalendar{totalContributions weeks{contributionDays{date contributionCount}}}";
const user = await gql(`{user(login:"${LOGIN}"){ id
	last:contributionsCollection{restrictedContributionsCount ${calendar}}
	${years.map((y) => `y${y}:contributionsCollection(from:"${y}-01-01T00:00:00Z",to:"${y}-12-31T23:59:59Z"){${calendar}}`).join(" ")}
	prs:pullRequests{totalCount} merged:pullRequests(states:MERGED){totalCount} open:pullRequests(states:OPEN){totalCount}
}}`);

const today = new Date().toISOString().slice(0, 10);
const daysOf = (c) => c.contributionCalendar.weeks.flatMap((w) => w.contributionDays);
const days = years.flatMap((y) => daysOf(user[`y${y}`])).filter((d) => d.date <= today);
const total = days.reduce((sum, d) => sum + d.contributionCount, 0);
if (old.total && total < old.total * 0.9) {
	console.log("Private contributions are not visible to this token. Keeping the saved numbers.");
	process.exit(0);
}

let streak = 0;
let run = 0;
const weekdays = Array(7).fill(0);
for (const d of days) {
	run = d.contributionCount ? run + 1 : 0;
	streak = Math.max(streak, run);
	weekdays[new Date(d.date).getUTCDay()] += d.contributionCount;
}

const stats = {
	...old,
	updated: today,
	total,
	years: years.map((y) => [y, user[`y${y}`].contributionCalendar.totalContributions]),
	streak,
	weekdays,
	lastYear: user.last.contributionCalendar.totalContributions,
	weeks: user.last.contributionCalendar.weeks.map((w) => ({ start: w.contributionDays[0].date, days: w.contributionDays.map((d) => [new Date(d.date).getUTCDay(), d.contributionCount]) })),
};
if (full || !old.prs) {
	// Each repo's language mix counts as much as the commits made to it, so vendored code cannot win on size.
	const since = new Date(Date.now() - 365 * 864e5).toISOString();
	const repositories = [];
	let after = "";
	do {
		const { repositoriesContributedTo: page } = await gql(`{user(login:"${LOGIN}"){repositoriesContributedTo(first:20${after},includeUserRepositories:true,contributionTypes:[COMMIT]){pageInfo{hasNextPage endCursor} nodes{
			isFork
			languages(first:10,orderBy:{field:SIZE,direction:DESC}){edges{size node{name}}}
			defaultBranchRef{target{... on Commit{history(author:{id:"${user.id}"},since:"${since}"){totalCount}}}}
		}}}}`);
		repositories.push(...page.nodes);
		after = page.pageInfo.hasNextPage ? `,after:"${page.pageInfo.endCursor}"` : "";
	} while (after);
	const share = {};
	let commits = 0;
	let repos = 0;
	for (const repository of repositories) {
		const mine = repository.defaultBranchRef?.target.history?.totalCount ?? 0;
		if (repository.isFork || !mine) continue;
		const edges = repository.languages.edges;
		const size = edges.reduce((sum, e) => sum + e.size, 0);
		if (!size) continue;
		commits += mine;
		repos += 1;
		for (const e of edges) share[e.node.name] = (share[e.node.name] ?? 0) + (mine * e.size) / size;
	}
	stats.languages = Object.entries(share).map(([name, n]) => [name, n / commits]).sort((a, b) => b[1] - a[1]).slice(0, 5);
	stats.languageCommits = commits;
	stats.languageRepos = repos;
	stats.prs = { total: user.prs.totalCount, merged: user.merged.totalCount, open: user.open.totalCount };
	stats.privateShare = user.last.restrictedContributionsCount / stats.lastYear;
}
await writeFile(FILE, JSON.stringify(stats) + "\n");
console.log({ total, streak, languages: stats.languages, commits: stats.languageCommits, repos: stats.languageRepos, prs: stats.prs, privateShare: stats.privateShare });
