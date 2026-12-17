import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '@/lib/db';
import { requireAdminSession } from '@/lib/auth';
import { handleApiError } from '@/lib/api-utils';
import { getDefaultEventFormFields } from '@/modules/events/lib/form-schema';

export async function POST(
    _req: NextRequest,
    context: { params: Promise<{ id: string }> }
) {
    try {
        const session = await requireAdminSession();
        const { id } = await context.params;

        const source = await prisma.event.findUnique({
            where: { id },
            include: { form: true },
        });
        if (!source) {
            return NextResponse.json({ error: 'Event not found.' }, { status: 404 });
        }

        const uniqueSuffix = Math.random().toString(36).slice(2, 6);
        const newSlug = `${source.slug.slice(0, 75)}-copy-${uniqueSuffix}`;

        const duplicated = await prisma.event.create({
            data: {
                title: `${source.title} (Copy)`,
                slug: newSlug,
                shortDescription: source.shortDescription,
                fullDescription: source.fullDescription,
                posterUrl: source.posterUrl,
                bannerUrl: source.bannerUrl,
                startDate: source.startDate,
                endDate: source.endDate,
                venue: source.venue,
                category: source.category,
                registrationOpensAt: source.registrationOpensAt,
                registrationClosesAt: source.registrationClosesAt,
                maxCapacity: source.maxCapacity,
                allowDuplicateEmail: source.allowDuplicateEmail,
                allowDuplicatePhone: source.allowDuplicatePhone,
                isFlagship: false,
                guidelines: source.guidelines,
                contactName: source.contactName,
                contactEmail: source.contactEmail,
                contactPhone: source.contactPhone,
                status: 'DRAFT',
                sheetAutoSync: source.sheetAutoSync,
                sheetTabName: source.sheetTabName,
                createdById: session.sub,
                form: {
                    create: {
                        schema: source.form?.schema ?? getDefaultEventFormFields(),
                        version: 1,
                    },
                },
            },
            include: { form: true },
        });

        return NextResponse.json({ event: duplicated }, { status: 201 });
    } catch (err) {
        return handleApiError(err);
    }
}
