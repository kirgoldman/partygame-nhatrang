import { site, week, type Game } from './site.ts';
import windowConfig from './calendar-window.json' with { type: 'json' };

const zone = 'Asia/Ho_Chi_Minh';
const dayMs = 86_400_000;
const dayNames = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];
export const calendarAnchor = windowConfig.anchor;
export const calendarStart = '2026-12-26';

export function vietnamDate(now = new Date()): string {
  const parts = new Intl.DateTimeFormat('en-CA', { timeZone: zone, year: 'numeric', month: '2-digit', day: '2-digit' }).formatToParts(now);
  const part = (type: string) => parts.find((p) => p.type === type)?.value;
  return `${part('year')}-${part('month')}-${part('day')}`;
}
export function addDays(date: string, days: number) {
  return new Date(Date.parse(date + 'T00:00:00Z') + days * dayMs).toISOString().slice(0, 10);
}
export function formatDate(date: string) {
  return new Intl.DateTimeFormat('ru-RU', { timeZone: 'UTC', day: 'numeric', month: 'long', year: 'numeric' }).format(new Date(date + 'T00:00:00Z'));
}

export type ClubEvent = { date: string; game: Game; slug: string; href: string; title: string; start: string; end: string; image: string };

export function eventsBetween(from: string, through: string): ClubEvent[] {
  const result: ClubEvent[] = [];
  for (let date = from; date <= through; date = addDays(date, 1)) {
    const weekday = dayNames[new Date(date + 'T00:00:00Z').getUTCDay()];
    for (const game of week.filter((g) => g.schemaDay === `https://schema.org/${weekday}`)) {
      const slug = `${date}-${game.slug}`;
      const title = game.slug === 'mafiya' ? 'Городская мафия в Нячанге' : `${game.name} в Нячанге`;
      result.push({ date, game, slug, href: `/afisha/${slug}/`, title,
        start: `${date}T19:00:00+07:00`, end: `${date}T23:00:00+07:00`,
        image: `/og/${game.slug}.png` });
    }
  }
  return result;
}

// Анонсы по утверждённому постоянному расписанию; переносы и запись — у организатора.
export const calendarEvents = eventsBetween(calendarStart, addDays(calendarAnchor, 42));
export const upcomingEvents = calendarEvents.filter((e) => e.date >= calendarAnchor);
export const nextEvents = (slug?: string) => upcomingEvents.filter((e) => !slug || e.game.slug === slug);

export function eventDescription(e: ClubEvent) {
  return `${e.title} — ${formatDate(e.date)}, ${site.hours}, ${site.venue.name}, ${site.venue.street}. ${e.game.priceText ?? site.priceText} за вечер. Игра на русском, новичкам объясняем правила. Предварительная запись в Telegram; уточните возможные изменения и свободные места.`;
}

export function datedEvent(e: ClubEvent) {
  const url = new URL(e.href, site.url).href;
  return {
    '@type': 'Event',
    '@id': url + '#event',
    name: `${e.title} — ${formatDate(e.date)}`,
    description: eventDescription(e),
    url,
    startDate: e.start,
    endDate: e.end,
    eventStatus: 'https://schema.org/EventScheduled',
    eventAttendanceMode: 'https://schema.org/OfflineEventAttendanceMode',
    inLanguage: 'ru',
    image: [new URL(e.image, site.url).href],
    location: { '@type': 'Place', name: site.venue.name, address: {
      '@type': 'PostalAddress', streetAddress: site.venue.street, addressLocality: site.venue.cityLatin,
      addressRegion: site.venue.region, postalCode: site.venue.postalCode, addressCountry: site.venue.country,
    }, hasMap: site.venue.mapUrl },
    organizer: { '@type': 'Organization', '@id': new URL('/#club', site.url).href, name: site.name, url: site.url },
    maximumAttendeeCapacity: e.game.seats,
    offers: { '@type': 'Offer', price: e.game.price ?? site.price, priceCurrency: site.currency,
      url: site.telegramGroup, description: 'Предварительная запись, оплата ведущему за вечер' },
  };
}
