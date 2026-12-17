import { NextResponse } from 'next/server';
import { ZodError, z } from 'zod';
import { AuthError } from './auth';

export function handleApiError(err: unknown) {
    if (err instanceof AuthError) {
        return NextResponse.json({ error: err.message }, { status: err.status });
    }
    if (err instanceof ZodError) {
        return NextResponse.json(
            {
                error: err.issues[0]?.message || 'Validation failed.',
                issues: err.issues.map((i) => ({ path: i.path.join('.'), message: i.message })),
            },
            { status: 400 }
        );
    }
    if (typeof err === 'object' && err !== null && 'code' in err) {
        const prismaErr = err as { code?: string; meta?: { target?: string[] } };
        if (prismaErr.code === 'P2002') {
            return NextResponse.json(
                { error: 'A record with this unique value (such as slug or email) already exists.' },
                { status: 409 }
            );
        }
        if (prismaErr.code === 'P2025') {
            return NextResponse.json({ error: 'Record not found.' }, { status: 404 });
        }
    }
    console.error('[API Error]', err);
    return NextResponse.json({ error: 'Internal server error.' }, { status: 500 });
}

function emptyToNull<T extends z.ZodTypeAny>(schema: T) {
    return z
        .preprocess((v) => (v === '' || v === null || v === undefined ? null : v), schema.nullable())
        .optional();
}

const optionalUrlOrPath = emptyToNull(
    z
        .string()
        .trim()
        .refine(
            (val) => val.startsWith('/') || val.startsWith('https://') || val.startsWith('http://'),
            'Must be a valid relative path or URL'
        )
);

const optionalDateSchema = emptyToNull(
    z.coerce.date({ message: 'Invalid date format' })
);

const optionalPositiveInt = z
    .preprocess((v) => {
        if (v === '' || v === null || v === undefined) return null;
        return Number(v);
    }, z.number().int('Must be a whole number').positive('Must be a positive number').nullable())
    .optional();

export const eventInputSchema = z.object({
    title: z.string().trim().min(2, 'Title is required').max(140),
    slug: z
        .string()
        .trim()
        .min(2, 'Slug is required')
        .max(90)
        .regex(/^[a-z0-9]+(?:-[a-z0-9]+)*$/, 'Slug must contain lowercase letters, numbers, and hyphens only'),
    shortDescription: z.string().trim().min(5, 'Short description is required').max(300),
    fullDescription: z.string().trim().min(10, 'Full description is required').max(10000),
    posterUrl: optionalUrlOrPath,
    bannerUrl: optionalUrlOrPath,
    startDate: z.coerce.date({ message: 'Invalid start date' }),
    endDate: z.coerce.date({ message: 'Invalid end date' }),
    venue: z.string().trim().min(2, 'Venue is required').max(200),
    category: z.string().trim().min(2).max(60).optional().default('Event'),
    registrationOpensAt: optionalDateSchema,
    registrationClosesAt: optionalDateSchema,
    maxCapacity: optionalPositiveInt,
    allowDuplicateEmail: z.boolean().optional().default(false),
    allowDuplicatePhone: z.boolean().optional().default(false),
    isFlagship: z.boolean().optional().default(false),
    guidelines: emptyToNull(z.string().trim().max(8000)),
    contactName: emptyToNull(z.string().trim().max(120)),
    contactEmail: emptyToNull(z.string().trim().email('Invalid contact email')),
    contactPhone: emptyToNull(z.string().trim().max(30)),
    status: z.enum(['DRAFT', 'PUBLISHED', 'REGISTRATION_CLOSED', 'COMPLETED', 'CANCELLED']).optional().default('DRAFT'),
    sheetAutoSync: z.boolean().optional().default(true),
    sheetTabName: z.string().trim().min(1).max(60).optional().default('Registrations'),
});

export const eventPatchSchema = eventInputSchema.partial();
