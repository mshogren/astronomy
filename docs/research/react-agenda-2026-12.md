# React agenda components for a 1-day to 1-week list — research, 2026-12-19

Question (Bazeia): is there a good React component for displaying agenda items, especially for a day
up to a week at once? Follow-up: planned use is FullCalendar to show events such as when Venus is up
on a given day.

All versions, publish dates, licences and GitHub facts below were checked against
registry.npmjs.org, api.github.com / raw.githubusercontent.com and package docs on 2026-12-19.
Package sizes are npm unpacked sizes.

## Recommendation

1. **If only an agenda list is needed** (no time grid): build a small custom list with `date-fns`
   (4.4.0, MIT, zero runtime deps) + `Intl.DateTimeFormat` (or `temporal-polyfill` 1.0.9, MIT) for
   IANA timezones. ~80–150 lines of React, ~5–15 KB tree-shaken, full control, no off-by-one or
   fixed-window quirks. Multi-day span splitting and RRULE expansion are yours to do.
2. **Best drop-in library: FullCalendar v7** — `@fullcalendar/react@7.2.0` (2026-12-17, MIT,
   fullcalendar/fullcalendar ~20.8k stars). `listDay` / `listWeek` presets (and any custom duration,
   e.g. 3 days) are **free/MIT**; Premium ($480+/yr) only covers timeline/resource views. In v7 the
   list plugin is inside the framework package: `@fullcalendar/react/list` (the old
   `@fullcalendar/list@6.1.22` is v6-only). Native React 17–19 rendering, IANA timezones through
   `temporal-polyfill` (no moment/luxon plugin), JSX hooks (`eventContent`, `listDayHeaderContent`,
   `noEventsContent`, `listDayFormat`, `listDayAltFormat`), granular classes. ~1.94 MB unpacked +
   ~1 MB temporal-polyfill, tree-shakable. v6-era tutorials (imports, `.fc-*` CSS) are outdated.
3. If already on **Mantine v9**: `@mantine/schedule@9.9.1` (2026-12-10, MIT) — standalone
   `<AgendaView rangeStart rangeEnd events renderEvent />` filters/group any 1–7 day range and
   expands multi-day events per date. Requires React `^19.2.0`, `@mantine/core`, `@mantine/dates`,
   `dayjs` (no built-in IANA display timezone; normalise timestamps first); heavy if Mantine is not
   already in the app.
4. If already on **MUI** and beta is acceptable: `@mui/x-scheduler@9.0.0-beta.18` (2026-12-18, MIT
   Community) — `<StandaloneAgendaView viewConfig={{ agenda: { dayCount: 1 | 7 } }} />`, IANA
   `displayTimezone`; Premium needed only for recurring events, lazy loading, EventTimeline. Needs
   full MUI Material + Emotion stack; API is still beta.

## Options evaluated

| Option | Version / date | Licence | 1–7 day agenda fit | Notes |
|---|---|---|---|---|
| date-fns / Intl custom list | date-fns 4.4.0 (2026-05-29); temporal-polyfill 1.0.9 (2026-11-29) | MIT | Exact | ~5–15 KB tree-shaken; you own multi-day splitting and recurrence |
| FullCalendar v7 (`@fullcalendar/react`) | 7.2.0 (2026-12-17) | MIT (list views free) | Excellent: `listDay`, `listWeek`, custom duration | Native React 19, IANA `timeZone`, temporal-polyfill, 1.94 MB unpacked |
| Mantine Schedule (`@mantine/schedule`) | 9.9.1 (2026-12-10) | MIT | Very good: `<AgendaView rangeStart rangeEnd>` | React 19.2+, dayjs, local/naive times, Mantine stack |
| MUI X Scheduler (`@mui/x-scheduler`) | 9.0.0-beta.18 (2026-12-18) | MIT Community / Premium | Very good: `StandaloneAgendaView`, `dayCount: 1 \| 7` | Beta; MUI + Emotion stack; good IANA timezone support |
| react-big-calendar | 1.20.0 (2026-06-01) | MIT | Awkward — see note | `agenda` view `length` is inclusive on both ends: default 30 shows 31 days, `length=7` shows 8, `length=0` gives 1 day but breaks Prev/Next navigation; table layout; timezone needs moment-timezone or luxon |
| Schedule-X | `@schedule-x/react` 4.1.0 + `@schedule-x/calendar` 4.9.2 (2026-11-25) | MIT (premium extras) | Poor | `WeekAgenda`/`MonthAgenda` hidden above 700 px (mobile only); `createViewList` is not scoped to a day/week and has no React event slot; runs Preact/Signals under React |
| Syncfusion EJ2 | `@syncfusion/ej2-react-schedule` 36.1.28 (2026-12-17) | Commercial; free Community under $1M revenue / ≤5 devs / ≤10 staff | Good: `agendaDaysCount` 1 or 7 | Very heavy (~28 MB unpacked) |
| Bryntum Calendar | `@bryntum/calendar-react-community` 8.0.3 (2026-12-11) | MIT community / Enterprise $850/dev/yr | Basic Agenda/EventList only in community | ~12.6 MB unpacked; Day/Month agenda, recurrence are Enterprise |
| KendoReact Scheduler | `@progress/kendo-react-scheduler` 18.1.0 (2026-12-11) | Commercial (AgendaView is Premium) | AgendaView exists | Paid; heavy dependency chain |
| DayPilot Lite | `@daypilot/daypilot-lite-react` 6.4.0 (2026-12-03) | Apache-2.0 | None | Day/Week/Month time grids only |
| Niche | `@ilamy/calendar` 3.3.1; `react-calendar-agenda` 1.1.0; `react-agenda` 0.0.8; `@toast-ui/react-calendar` 2.1.3 | MIT | None usable | No agenda list (or abandoned/archived) |

## Using FullCalendar with `getRiseTransitSet` (Venus "up" intervals)

```ts
const jdToDate = (t: JulianDate) =>
  new Date((t.jd + t.offset - 2440587.5) * 86400000);

const rts = await astro.getRiseTransitSet(Ephem.Venus, jd0, lat, lon);
// timed event: when Venus is above the standard altitude
{ title: 'Venus up', start: jdToDate(rts.rise), end: jdToDate(rts.set) }
```

- Set `timeZone: 'America/Edmonton'` on the calendar (v7's temporal-polyfill handles IANA zones);
  pass `Date` objects, don't format strings yourself.
- **Cross-midnight runs:** if the body is already up at 0h, `getRiseTransitSet` gives the next set
  before the next rise (Venus example: rise 12:25, set 02:55). For a per-day list clip visibility
  into intervals per civil day: for day [D0, D1), visible when `rise < D1 && set > D0` gives
  `[max(D0, rise), min(D1, set)]`, chaining the adjacent day's rise/set for the wrapped part.
- **Circumpolar / never rises:** `rise` and `set` are `null` but `transit` still exists; check the
  altitude at transit against the standard altitude to decide between an `allDay: true` "up all
  day" event and no event.
- Optional transit marker: `{ title: 'Venus transit', start: jdToDate(rts.transit) }`, or a single
  Custom JSX row via `eventContent`.
- The same builder works for the Sun (default standard altitude −0.8333) or a custom threshold.
