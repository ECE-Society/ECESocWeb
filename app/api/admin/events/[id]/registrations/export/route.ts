import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '@/lib/db';
import { requireAdminSession } from '@/lib/auth';
import { handleApiError } from '@/lib/api-utils';
import { escapeCsvCell } from '@/modules/events/lib/event-queries';
import type { FormFieldDefinition } from '@/modules/events/lib/form-schema';

export async function GET(
    _req: NextRequest,
    context: { params: Promise<{ id: string }> }
) {
    try {
        await requireAdminSession();
        const { id } = await context.params;

        const event = await prisma.event.findUnique({
            where: { id },
            include: { form: true },
        });
        if (!event) {
            return NextResponse.json({ error: 'Event not found.' }, { status: 404 });
        }

        const registrations = await prisma.registration.findMany({
            where: { eventId: id },
            orderBy: { registeredAt: 'asc' },
            include: { sheetSync: true },
        });

        const fields = (Array.isArray(event.form?.schema) ? event.form?.schema : []) as FormFieldDefinition[];
        const headers = [
            'Registration ID',
            'Registered At',
            'Participant Name',
            'Email',
            'Phone',
            'Status',
            'Sheet Sync Status',
            ...fields.map((f) => f.label),
        ];

        const rows = registrations.map((reg) => {
            const data = (reg.formData && typeof reg.formData === 'object' ? reg.formData : {}) as Record<string, unknown>;
            const dynamicCells = fields.map((f) => {
                const val = data[f.key];
                if (Array.isArray(val)) {
                    if (val.length > 0 && typeof val[0] === 'object' && val[0] !== null) {
                        return escapeCsvCell(
                            val.map((m: Record<string, unknown>) => `${m.name ?? ''} (${m.email ?? ''})`).join('; ')
                        );
                    }
                    return escapeCsvCell(val.join(', '));
                }
                if (typeof val === 'object' && val !== null && 'url' in val) {
                    return escapeCsvCell((val as { url?: string }).url ?? '');
                }
                return escapeCsvCell(val ?? '');
            });

            return [
                escapeCsvCell(reg.registrationCode),
                escapeCsvCell(reg.registeredAt.toISOString()),
                escapeCsvCell(reg.participantName),
                escapeCsvCell(reg.participantEmail),
                escapeCsvCell(reg.participantPhone || ''),
                escapeCsvCell(reg.status),
                escapeCsvCell(reg.sheetSync?.status || 'PENDING'),
                ...dynamicCells,
            ].join(',');
        });

        const csvContent = [headers.map(escapeCsvCell).join(','), ...rows].join('\r\n');
        const filename = `${event.slug}-registrations.csv`;

        return new NextResponse(csvContent, {
            status: 200,
            headers: {
                'Content-Type': 'text/csv; charset=utf-8',
                'Content-Disposition': `attachment; filename="${filename}"`,
            },
        });
    } catch (err) {
        return handleApiError(err);
    }
}
