// node city/build.mjs            draws the city from live data into dist/
// node city/build.mjs data.json  same, from a saved response
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { city } from './city.mjs';

const user = process.env.GITHUB_REPOSITORY_OWNER || 'soban-iftikhar';
const query = `{user(login:"${user}"){contributionsCollection{contributionCalendar{totalContributions weeks{contributionDays{date contributionCount}}}}}}`;

async function live() {
  const r = await fetch('https://api.github.com/graphql', { method: 'POST', headers: { authorization: `bearer ${process.env.GITHUB_TOKEN}` }, body: JSON.stringify({ query }) });
  const j = await r.json();
  if (!r.ok || j.errors || !j.data?.user) throw new Error(`GitHub said no: ${r.status} ${JSON.stringify(j.errors || j.message)}`);
  return j;
}

const res = process.argv[2] ? JSON.parse(readFileSync(process.argv[2])) : await live();
const cal = res.data.user.contributionsCollection.contributionCalendar;
const days = cal.weeks.flatMap(w => w.contributionDays).map(d => ({ date: d.date, count: d.contributionCount }));
mkdirSync('dist', { recursive: true });
for (const dark of [false, true]) {
  const svg = city(days, cal.totalContributions, { dark });
  writeFileSync(`dist/city-${dark ? 'night' : 'day'}.svg`, svg);
  console.log(dark ? 'night' : 'day', Math.round(svg.length / 1024) + ' KB');
}
