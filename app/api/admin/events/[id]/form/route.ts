import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '@/lib/db';
import { requireAdminSession } from '@/lib/auth';
import { handleApiError } from '@/lib/api-utils';
import { eventFormSchema } from '@/modules/events/lib/form-schema';

export async function GET(
    _req: NextRequest,
    context: { params: Promise<{ id: string }> }
) {
    try {
        await requireAdminSession();
        const { id } = await context.params;

        const form = await prisma.eventForm.findUnique({
            where: { eventId: id },
        });
        if (!form) {
            return NextResponse.json({ error: 'Event form not found.' }, { status: 404 });
        }
        return NextResponse.json({ form });
    } catch (err) {
        return handleApiError(err);
    }
}

async function saveFormSchema(
    req: NextRequest,
    context: { params: Promise<{ id: string }> }
) {
    try {
        await requireAdminSession();
        const { id } = await context.params;
        const body = await req.json();
        const parsedFields = eventFormSchema.parse(body.schema ?? body.fields ?? body);

        const eventExists = await prisma.event.findUnique({ where: { id }, select: { id: true } });
        if (!eventExists) {
            return NextResponse.json({ error: 'Event not found.' }, { status: 404 });
        }

        const existingForm = await prisma.eventForm.findUnique({ where: { eventId: id } });
        const form = await prisma.eventForm.upsert({
            where: { eventId: id },
            create: {
                eventId: id,
                schema: parsedFields,
                version: 1,
            },
            update: {
                schema: parsedFields,
                version: (existingForm?.version ?? 0) + 1,
            },
        });

        return NextResponse.json({ form });
    } catch (err) {
        return handleApiError(err);
    }
}

export async function POST(req: NextRequest, context: { params: Promise<{ id: string }> }) {
    return saveFormSchema(req, context);
}

export async function PATCH(req: NextRequest, context: { params: Promise<{ id: string }> }) {
    return saveFormSchema(req, context);
}
