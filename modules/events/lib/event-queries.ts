import { prisma } from '@/lib/db';
import type { Event, EventStatus } from '@prisma/client';
import type { FormFieldDefinition } from './form-schema';

export type PublicRegistrationAvailability =
    | { state: 'REGISTER_NOW'; label: 'Register Now'; canRegister: true }
    | { state: 'OPENS_SOON'; label: 'Registration Opens Soon'; canRegister: false }
    | { state: 'FULL'; label: 'Capacity Reached'; canRegister: false }
    | { state: 'CLOSED'; label: 'Registration Closed'; canRegister: false }
    | { state: 'COMPLETED'; label: 'Event Completed'; canRegister: false }
    | { state: 'CANCELLED'; label: 'Event Cancelled'; canRegister: false };

export const PUBLIC_EVENT_STATUSES: EventStatus[] = [
    'PUBLISHED',
    'REGISTRATION_CLOSED',
    'COMPLETED',
    'CANCELLED',
];

export function computeRegistrationAvailability(
    event: Pick<Event, 'status' | 'registrationOpensAt' | 'registrationClosesAt' | 'maxCapacity' | 'endDate'>,
    confirmedCount: number,
    now = new Date()
): PublicRegistrationAvailability {
    if (event.status === 'CANCELLED') {
        return { state: 'CANCELLED', label: 'Event Cancelled', canRegister: false };
    }
    if (event.status === 'COMPLETED' || event.endDate < now) {
        return { state: 'COMPLETED', label: 'Event Completed', canRegister: false };
    }
    if (event.status === 'REGISTRATION_CLOSED') {
        return { state: 'CLOSED', label: 'Registration Closed', canRegister: false };
    }
    if (event.status !== 'PUBLISHED') {
        return { state: 'CLOSED', label: 'Registration Closed', canRegister: false };
    }
    if (event.registrationOpensAt && now < event.registrationOpensAt) {
        return { state: 'OPENS_SOON', label: 'Registration Opens Soon', canRegister: false };
    }
    if (event.registrationClosesAt && now > event.registrationClosesAt) {
        return { state: 'CLOSED', label: 'Registration Closed', canRegister: false };
    }
    if (event.maxCapacity !== null && event.maxCapacity !== undefined && confirmedCount >= event.maxCapacity) {
        return { state: 'FULL', label: 'Capacity Reached', canRegister: false };
    }
    return { state: 'REGISTER_NOW', label: 'Register Now', canRegister: true };
}

export async function getPublicEvents() {
    try {
        const events = await prisma.event.findMany({
            where: { status: { in: PUBLIC_EVENT_STATUSES } },
            orderBy: [{ isFlagship: 'desc' }, { startDate: 'desc' }],
            include: {
                _count: {
                    select: {
                        registrations: { where: { status: 'CONFIRMED' } },
                    },
                },
            },
        });

        const now = new Date();
        return events.map((ev) => ({
            ...ev,
            confirmedCount: ev._count.registrations,
            availability: computeRegistrationAvailability(ev, ev._count.registrations, now),
        }));
    } catch {
        // Allows static/build rendering cleanly if DB isn't reachable during isolated builds
        return [];
    }
}

export async function getPublicEventBySlug(slug: string) {
    try {
        const event = await prisma.event.findFirst({
            where: {
                slug,
                status: { in: PUBLIC_EVENT_STATUSES },
            },
            include: {
                form: true,
                _count: {
                    select: {
                        registrations: { where: { status: 'CONFIRMED' } },
                    },
                },
            },
        });
        if (!event) return null;

        const fields = (Array.isArray(event.form?.schema) ? event.form?.schema : []) as FormFieldDefinition[];
        return {
            ...event,
            fields,
            confirmedCount: event._count.registrations,
            availability: computeRegistrationAvailability(event, event._count.registrations),
        };
    } catch {
        return null;
    }
}

export function escapeCsvCell(value: unknown): string {
    const str = value === undefined || value === null ? '' : String(value);
    if (/[",\n\r]/.test(str)) {
        return `"${str.replace(/"/g, '""')}"`;
    }
    return str;
}

export function slugifyEventTitle(title: string): string {
    return (
        title
            .toLowerCase()
            .trim()
            .replace(/[^a-z0-9]+/g, '-')
            .replace(/^-+|-+$/g, '')
            .slice(0, 72) || `event-${Date.now()}`
    );
}
